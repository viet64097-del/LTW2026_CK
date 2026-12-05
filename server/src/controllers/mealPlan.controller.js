const MealPlan = require("../../models/MealPlan");
const Recipe = require("../../models/Recipe");

const mealTypes = ["breakfast", "lunch", "dinner"];

function parseDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return date;
}

function getWeekFilter(userId, weekStart) {
  const startDate = parseDateOnly(weekStart);
  if (!startDate) return null;

  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 7);
  return { userId, date: { $gte: startDate, $lt: endDate } };
}

exports.listMealPlans = async (req, res, next) => {
  try {
    const filter = getWeekFilter(req.user.id, req.query.weekStart);

    if (!filter) {
      return res.status(400).json({
        message: "weekStart phải có định dạng YYYY-MM-DD",
      });
    }

    const mealPlans = await MealPlan.find(filter)
      .populate("recipeId", "title imageUrl cookingTime servings ingredient ingredients status")
      .sort({ date: 1, mealType: 1, _id: 1 });

    res.json({ data: mealPlans });
  } catch (error) {
    next(error);
  }
};

exports.addMealPlan = async (req, res, next) => {
  try {
    const { recipeId, date, mealType } = req.body ?? {};
    const parsedDate = parseDateOnly(date);

    if (!recipeId || !parsedDate || !mealTypes.includes(mealType)) {
      return res.status(400).json({
        message: "Cần có recipeId, ngày hợp lệ và bữa ăn hợp lệ",
      });
    }

    const recipe = await Recipe.findOne({
      _id: recipeId,
      status: "approved",
    });

    if (!recipe) {
      return res.status(404).json({
        message: "Không tìm thấy công thức đã được duyệt",
      });
    }

    const mealPlan = await MealPlan.create({
      userId: req.user.id,
      recipeId,
      date: parsedDate,
      mealType,
    });

    res.status(201).json({
      message: "Đã thêm món vào thực đơn",
      data: mealPlan,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Món này đã có trong bữa đó",
      });
    }

    next(error);
  }
};

exports.getShoppingList = async (req, res, next) => {
  try {
    const filter = getWeekFilter(req.user.id, req.query.weekStart);

    if (!filter) {
      return res.status(400).json({
        message: "weekStart phải có định dạng YYYY-MM-DD",
      });
    }

    const mealPlans = await MealPlan.find(filter).populate("recipeId", "title ingredient ingredients");

    const grouped = mealPlans.reduce((allIngredients, mealPlan) => {
      const ingredients = mealPlan.recipeId?.toJSON().ingredient ?? [];

      return ingredients.reduce((groups, item) => {
        const name = item.name.trim();
        const unit = item.unit.trim();
        const key = `${name.toLowerCase()}\u0000${unit.toLowerCase()}`;

        if (!groups[key]) {
          groups[key] = { name, unit, amount: 0 };
        }

        groups[key].amount += Number(item.amount);
        return groups;
      }, allIngredients);
    }, {});

    res.json({ data: Object.values(grouped) });
  } catch (error) {
    next(error);
  }
};

exports.clearWeek = async (req, res, next) => {
  try {
    const filter = getWeekFilter(req.user.id, req.query.weekStart);
    if (!filter) {
      return res.status(400).json({ message: "weekStart phải có định dạng YYYY-MM-DD" });
    }

    await MealPlan.deleteMany(filter);
    res.json({ message: "Đã xóa thực đơn tuần" });
  } catch (error) {
    next(error);
  }
};

exports.deleteMealPlan = async (req, res, next) => {
  try {
    const mealPlan = await MealPlan.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!mealPlan) {
      return res.status(404).json({
        message: "Không tìm thấy món trong thực đơn của bạn",
      });
    }

    res.json({ message: "Đã xóa món khỏi thực đơn" });
  } catch (error) {
    next(error);
  }
};
