const path = require('node:path');
const { createHash } = require('node:crypto');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const args = process.argv.slice(2);
const extend = args.length === 1 && args[0] === '--extend';
if (extend) {
    mongoose.set('autoCreate', false);
    mongoose.set('autoIndex', false);
}

const bcrypt = require('bcryptjs');
const connectDB = require('./src/config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Recipe = require('./models/Recipe');
const Review = require('./models/Review');
const MealPlan = require('./models/MealPlan');
const { refreshRecipeRatingStats } = require('./src/services/recipeRatingStats');
const demoRecipes = require('./data/demoRecipes');

const demoUsers = [
    ['admin', 'admin@gmail.com', 'Quản trị viên (Admin)', 'admin'],
    ['member1', 'member1@gmail.com', 'Nguyễn Văn An', 'member'],
    ['member2', 'member2@gmail.com', 'Trần Thị Bình', 'member'],
    ['member3', 'member3@example.com', 'Lê Minh Anh', 'member']
];

const demoCategories = [
    ['mon-man', 'Món mặn', 'Các món dùng trong bữa chính.'],
    ['mon-canh', 'Món canh', 'Canh và súp dùng trong bữa cơm.'],
    ['mon-an-sang', 'Món ăn sáng', 'Các món cho bữa sáng.'],
    ['do-uong-trang-mieng', 'Đồ uống & Tráng miệng', 'Đồ uống và món ngọt.'],
    ['mon-an-vat', 'Món ăn vặt', 'Các món ăn nhẹ.']
];

const upsertOptions = { upsert: true, runValidators: true };

function photoUrl(id) {
    return 'https://images.unsplash.com/photo-' + id + '?w=800';
}

function recipeFields(demo, authorId, categoryId) {
    const imageUrl = photoUrl(demo.photo);
    return {
        authorId,
        categoryId,
        title: demo.title,
        description: demo.description,
        imageUrl,
        cookingTime: demo.cookingTime,
        servings: demo.servings,
        difficulty: demo.difficulty,
        ingredient: demo.ingredients.map(([name, amount, unit]) => ({ name, amount, unit })),
        steps: demo.steps.map(([name, amount], index) => ({
            name,
            amount,
            imageUrl: index === demo.steps.length - 1 ? imageUrl : ''
        })),
        status: demo.status ?? 'approved'
    };
}

async function seedRecipe(demo, fields) {
    const existing = await Recipe.collection.findOne({ title: fields.title, authorId: fields.authorId });
    if (existing) {
        const condition = { _id: existing._id };
        const repairs = {};
        if (demo.legacy && !existing.ingredient?.length) {
            condition.ingredient = Object.hasOwn(existing, 'ingredient') ? existing.ingredient : { $exists: false };
            repairs.ingredient = fields.ingredient;
        }
        if (demo.legacy && (!existing.steps?.length || existing.steps.every((step) => !step.name))) {
            condition.steps = Object.hasOwn(existing, 'steps') ? existing.steps : { $exists: false };
            repairs.steps = fields.steps;
        }
        if (demo.previousPhoto && existing.imageUrl?.split('?')[0] === photoUrl(demo.previousPhoto).split('?')[0]) {
            condition.imageUrl = existing.imageUrl;
            repairs.imageUrl = fields.imageUrl;
        }

        if (Object.keys(repairs).length) {
            const result = await Recipe.collection.updateOne(condition, { $set: repairs });
            return { id: existing._id, added: 0, repaired: result.modifiedCount };
        }
        return { id: existing._id, added: 0, repaired: 0 };
    }

    const stableId = createHash('sha256').update('cooker-demo:' + demo.key).digest('hex').slice(0, 24);
    const id = new mongoose.Types.ObjectId(stableId);
    const result = await Recipe.updateOne({ _id: id }, { $setOnInsert: fields }, upsertOptions);
    return { id, added: result.upsertedCount, repaired: 0 };
}

async function seedMemberExamples(users, recipes) {
    const member = users.get('member1');
    const today = new Date();
    const monday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    const slots = [
        [0, 'breakfast', 'pho-ga'],
        [0, 'lunch', 'thit-ba-chi-kho-trung-cut'],
        [0, 'lunch', 'canh-chua-ca-loc'],
        [0, 'dinner', 'com-chien'],
        [1, 'breakfast', 'sua-chua-trai-cay'],
        [1, 'lunch', 'canh-ca-chua-trung'],
        [1, 'dinner', 'canh-ga-nuoc-mam']
    ];

    await MealPlan.bulkWrite(slots.map(([offset, mealType, key]) => {
        const date = new Date(monday);
        date.setUTCDate(date.getUTCDate() + offset);
        const entry = { userId: member._id, recipeId: recipes.get(key), date, mealType };
        return { updateOne: { filter: entry, update: { $setOnInsert: entry }, upsert: true } };
    }));
    await User.updateOne(
        { _id: member._id },
        { $addToSet: { favorites: { $each: [recipes.get('canh-chua-ca-loc'), recipes.get('com-chien')] } } }
    );
}

async function main() {
    if (args.length && !extend) throw new Error('Dùng npm run seed hoặc npm run seed -- --extend.');

    await connectDB();
    const models = [User, Category, Recipe, Review, MealPlan];
    if (!extend && (await Promise.all(models.map((model) => model.exists({})))).some(Boolean)) {
        throw new Error('Database đã có dữ liệu. Dùng npm run seed -- --extend để bổ sung dữ liệu demo.');
    }
    if (!extend) await Promise.all(models.map((model) => model.init()));

    const passwordHash = await bcrypt.hash('123456', 10);
    const users = new Map();
    for (const [key, email, name, role] of demoUsers) {
        const user = await User.findOneAndUpdate(
            { email },
            { $setOnInsert: { name, passwordHash, role } },
            { ...upsertOptions, returnDocument: 'after' }
        );
        if (user.role !== role) throw new Error('Vai trò tài khoản demo khác với dữ liệu hiện có: ' + email);
        users.set(key, user);
    }

    const categories = new Map();
    for (const [slug, name, description] of demoCategories) {
        const category = await Category.findOneAndUpdate(
            { slug },
            { $setOnInsert: { name, description } },
            { ...upsertOptions, returnDocument: 'after' }
        );
        categories.set(slug, category);
    }

    const recipes = new Map();
    let recipesAdded = 0;
    let recipesRepaired = 0;
    let reviewsAdded = 0;
    for (const demo of demoRecipes) {
        const fields = recipeFields(demo, users.get(demo.author)._id, categories.get(demo.category)._id);
        const { id, added, repaired } = await seedRecipe(demo, fields);
        recipes.set(demo.key, id);
        recipesAdded += added;
        recipesRepaired += repaired;

        if (demo.reviews?.length) {
            for (const [member, rating, comment] of demo.reviews) {
                const identity = { recipeId: id, userId: users.get(member)._id };
                const result = await Review.updateOne(
                    identity,
                    { $setOnInsert: { ...identity, rating, comment } },
                    upsertOptions
                );
                reviewsAdded += result.upsertedCount;
            }
            await refreshRecipeRatingStats(id);
        }
    }

    if (!extend) await seedMemberExamples(users, recipes);

    console.log('Đã thêm ' + recipesAdded + ' công thức và ' + reviewsAdded + ' đánh giá.');
    console.log('Đã bổ sung nội dung cho ' + recipesRepaired + ' công thức demo cũ.');
}

main().catch((error) => {
    console.error('Lỗi nạp dữ liệu mẫu:', error.message);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
