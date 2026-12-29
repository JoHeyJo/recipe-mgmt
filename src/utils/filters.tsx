import { RecipeContextType } from "../context/RecipeContext";
import { Ingredients, Instructions, Recipe, Ingredient } from "./types";

function filterOutIngredientTemplate(ingredients: Ingredients) {
  const i =  ingredients.reduce((filtered, ingredient) => {
    console.log(
      ingredient.amount.id || ingredient.item.id || ingredient.unit.id,
    );
    if(ingredient.amount.id || ingredient.item.id || ingredient.unit.id){
      filtered.push(ingredient);
    }
    return filtered;
  },[])

  console.log("filtered ingredients:",i)

}

/** Filters out template data */
export function filterTemplate(recipe: Recipe, template: Recipe) {
  const ingredients = compareIngredients(
    template.ingredients,
    recipe.ingredients,
  )
    ? recipe.ingredients
    : null;
  const instructions = compareInstructions(
    template.instructions,
    recipe.instructions,
  )
    ? recipe.instructions
    : null;
  const name = compareNames(template.name, recipe.name) ? recipe.name : null;
  const notes = compareNotes(template.notes, recipe.notes)
    ? recipe.notes
    : null;
  // console.log("ingredients:",ingredients);

  checksForEmptyForm(ingredients, instructions, name, notes);
  checksForRecipeName(name);
  checksForEmptyItemInput(recipe.ingredients);

  return { id: null, name, notes, ingredients, instructions };
}
// Filter out ingredient template before checking for item
// Filter out instructions templates before checking for instructions
// compareIngredients should not return object, just "alteted"

/** Empty item name validation -  if another part of the ingredient amount or unit is populated
 * find empty item.name field and throw error */
function checksForEmptyItemInput(ingredients: Ingredients) {
  const isEmpty = ingredients.some(
    (part) =>
      part.item.id === null &&
      (part.amount.id !== null || part.unit.id !== null),
  );
  if (isEmpty) throw { message: "To add ingredient an item name is required." };
}

/** Compares titles */
export function compareNames(original: string, edited: string) {
  return original === edited ? null : edited;
}

/** Executes deep comparison NOTE: mutated = edited ingredients object
 * remove template ingredients
 * compare ingredients
 */
export function compareIngredients(
  original: Ingredients,
  mutated: Ingredients,
) {
  // console.log("original:",original)
  // console.log("mutated:",mutated)
  // if mutated ingredient id is null then
  filterOutIngredientTemplate(mutated)
  const isAltered = mutated.find((ingredient, index) => {
    return (
      // checks for empty ingredient input
      (ingredient?.amount?.id !== null ||
        ingredient?.unit?.id !== null ||
        ingredient?.item?.id !== null) &&
      //checks for differences between original and mutated ingredient
      (ingredient?.amount?.id !== original[index]?.amount?.id ||
        ingredient?.unit?.id !== original[index]?.unit?.id ||
        ingredient?.item?.id !== original[index]?.item?.id)
    );
  });
  // console.log("return compareIngredients", isAltered)
  return isAltered ? "altered" : null;
}

/** Executes quick comparison of instructions */
export function compareInstructions(
  original: Instructions,
  edited: Instructions,
) {
  const isAltered = edited.find((editedInstruction, index) => {
    // check out of bounds
    return (
      editedInstruction.instruction !==
      (original[index] ? original[index].instruction : "")
    );
  });
  return isAltered ? "altered" : null;
}

/** Executes quick comparison of notes */
export function compareNotes(original: string, edited: string) {
  return original === edited ? null : "altered";
}

/** Filters out recipe data that hasn't changed */
export function filterRecipe(originalRecipe: Recipe, recipe: Recipe) {
  const filteredData = {
    created_by_id: null,
    name: compareNames(originalRecipe.name, recipe.name),
    ingredients: filterIngredients(
      originalRecipe.ingredients,
      recipe.ingredients,
    ),
    instructions: filterInstructions(
      originalRecipe.instructions,
      recipe.instructions,
    ),
    notes: filterNotes(originalRecipe.notes, recipe.notes),
  };
  return filteredData;
}

/** Compares edited to original notes, returns edited notes */
function filterNotes(original: string, edited: string) {
  if (edited === "") return edited;
  return original === edited ? null : edited;
}

/** Compares edited to original instructions and filters out non-edited fields */
function filterInstructions(original: Instructions, edited: Instructions) {
  const alteredInstructions = edited.reduce(
    (instructions, instruction, index) => {
      // handles indexing an empty element slot when an additional instruction is created
      // if edited doesn't === original return edited - first check that there is an original instructions on the same index
      if (
        instruction.instruction !==
        (original[index] ? original[index].instruction : "")
      ) {
        const editedInstruction = {
          oldId: original[index] ? original[index].id : null, // the instruction's own id
          newId: instruction.id,
        };
        instructions.push(editedInstruction);
      }
      return instructions;
    },
    [],
  );
  return alteredInstructions.length === 0 ? null : alteredInstructions;
}

// Applies when additional ingredient fields are added. Prevents reading undefined prop
function handleAdditionalInput(
  edited: Ingredient,
  originals: Ingredients,
  property: string,
  index: number,
) {
  if (!originals[index]) return edited[property];
  if (!edited && property === "item") return originals[index][property];
  if (edited && property === "item") return edited[property];
  if (edited)
    return edited[property] === originals[index][property]
      ? null
      : edited[property];
}

/** Compares edited to original ingredients and filters out non-edited fields */
function filterIngredients(
  originalIngredients: Ingredients,
  edited: Ingredients,
) {
  const alteredIngredients = edited.reduce(
    (alteredIngredients, editedIngredient, index) => {
      const amount = handleAdditionalInput(
        editedIngredient,
        originalIngredients,
        "amount",
        index,
      );
      const item = handleAdditionalInput(
        editedIngredient,
        originalIngredients,
        "item",
        index,
      );
      const unit = handleAdditionalInput(
        editedIngredient,
        originalIngredients,
        "unit",
        index,
      );

      const alteredIngredient = {
        id: editedIngredient.ingredient_id || null,
        // below can be refactored to only send id instead of entire object
        amount: amount,
        item: item,
        unit: unit,
      };
      const isInputModified = amount || item || unit;
      // adds only modified ingredients and not newly created empty ingredient input
      if (isInputModified) {
        // differentiates between an empty ingredient input and modified ingredient
        const isAmountModified = amount ? amount.id : false;
        const isUnitModified = unit ? unit.id : false;
        const isItemModified = item ? item.id : false;

        const isIngredientModified =
          isAmountModified || isUnitModified || isItemModified;

        if (isIngredientModified) alteredIngredients.push(alteredIngredient);
      }
      return alteredIngredients;
    },
    [],
  );

  // removes empty ingredient inputs from mutated data that user left
  const shouldInclude = alteredIngredients.filter((ingredient) => {
    return ingredient.item || ingredient.amount || ingredient.unit;
  });

  return shouldInclude.length === 0 ? null : alteredIngredients;
}

/** Checks if entire recipe form is empty */
function checksForEmptyForm(ingredients, instructions, name, notes) {
  if (!ingredients && !instructions && !name && !notes)
    throw { message: "Add name to create recipe template..." };
}

/** Checks if recipe form needs name for submission*/
function checksForRecipeName(name) {
  if (!name)
    throw {
      message: "To create recipe template name is recipe name is required.",
    };
}
