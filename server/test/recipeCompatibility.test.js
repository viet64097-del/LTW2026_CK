const assert = require('node:assert/strict');
const test = require('node:test');
const Recipe = require('../models/Recipe');

test('serves ingredients and steps from a legacy recipe using the current API fields', () => {
    const recipe = Recipe.hydrate({
        ingredients: [{ name: 'Thịt ba chỉ', amount: 500, unit: 'gram' }],
        steps: [{ stepNumber: 1, instruction: 'Sơ chế thịt.', timerMinutes: 10 }]
    });

    const result = recipe.toJSON();
    assert.deepEqual(result.ingredient, [{ name: 'Thịt ba chỉ', amount: 500, unit: 'gram' }]);
    assert.equal(result.steps[0].name, 'Sơ chế thịt.');
    assert.equal(result.steps[0].amount, 10);
    assert.equal(recipe.ingredient.length, 0);
});

test('uses current ingredients when the recipe also carries an older ingredient list', () => {
    const result = Recipe.normalizeLegacyFields({
        ingredient: [{ name: 'Cà chua', amount: 2, unit: 'quả' }],
        ingredients: [{ name: 'Thịt ba chỉ', amount: 500, unit: 'gram' }],
        steps: [{ name: 'Rửa cà chua.', amount: 0 }]
    });

    assert.deepEqual(result.ingredient, [{ name: 'Cà chua', amount: 2, unit: 'quả' }]);
    assert.deepEqual(result.steps, [{ name: 'Rửa cà chua.', amount: 0 }]);
});
