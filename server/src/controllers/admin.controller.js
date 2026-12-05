const Recipe = require("../../models/Recipe");
const Review = require("../../models/Review");
const { refreshRecipeRatingStats } = require("../services/recipeRatingStats");

function populateRecipeForReview(query) {
  return query
    .populate("authorId", "name email")
    .populate("categoryId", "name");
}

exports.listPendingRecipes = async (req, res, next) => {
  try {
    const recipes = await populateRecipeForReview(Recipe.find({ status: "pending" }))
      .sort({ createdAt: 1, _id: 1 });

    res.json({ data: recipes });
  } catch (error) {
    next(error);
  }
};

exports.listRecipes = async (req, res, next) => {
  try {
    const { status } = req.query;
    if (status !== undefined && !["pending", "approved", "hidden"].includes(status)) {
      return res.status(400).json({ message: "Trạng thái công thức không hợp lệ" });
    }

    const recipes = await populateRecipeForReview(Recipe.find(status ? { status } : {}))
      .sort({ createdAt: -1, _id: -1 });
    res.json({ data: recipes });
  } catch (error) {
    next(error);
  }
};

exports.getRecipe = async (req, res, next) => {
  try {
    const recipe = await populateRecipeForReview(Recipe.findById(req.params.id));
    if (!recipe) {
      return res.status(404).json({ message: "Không tìm thấy công thức" });
    }
    res.json({ data: recipe });
  } catch (error) {
    next(error);
  }
};

exports.updateRecipeStatus = async (req, res, next) => {
  try {
    const { status } = req.body ?? {};

    if (!["approved", "hidden"].includes(status)) {
      return res.status(400).json({
        message: "status chỉ được là approved hoặc hidden",
      });
    }

    const recipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after", runValidators: true }
    );

    if (!recipe) {
      return res.status(404).json({ message: "Không tìm thấy công thức" });
    }

    res.json({ message: "Đã cập nhật trạng thái", data: recipe });
  } catch (error) {
    next(error);
  }
};

exports.listReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate("recipeId", "title")
      .populate("userId", "name")
      .sort({ createdAt: -1, _id: -1 });

    return res.json({ data: reviews });
  } catch (error) {
    next(error);
  }
};

exports.updateReviewVisibility = async (req, res, next) => {
  try {
    const { isHidden } = req.body || {};
    if (typeof isHidden !== "boolean") {
      return res.status(400).json({ message: "isHidden phải là true hoặc false" });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { $set: { isHidden } },
      { returnDocument: "after" }
    );
    if (!review) {
      return res.status(404).json({ message: "Không tìm thấy đánh giá" });
    }

    const stats = await refreshRecipeRatingStats(review.recipeId);
    return res.json({
      message: isHidden ? "Đã ẩn đánh giá" : "Đã hiện lại đánh giá",
      data: review,
      ...stats,
    });
  } catch (error) {
    next(error);
  }
};

exports.getTopRatedRecipes = async (req, res, next) => {
  try {
    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 10, 1),
      50
    );

    const rankings = Review.aggregate([
      { $match: { isHidden: { $ne: true } } },
      {
        $group: {
          _id: "$recipeId",
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "recipes",
          localField: "_id",
          foreignField: "_id",
          as: "recipe",
        },
      },
      { $unwind: "$recipe" },
      { $match: { "recipe.status": "approved" } },
      { $sort: { averageRating: -1, reviewCount: -1, _id: 1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "categories",
          localField: "recipe.categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "recipe.authorId",
          foreignField: "_id",
          as: "author",
        },
      },
      {
        $project: {
          _id: 0,
          recipeId: "$_id",
          title: "$recipe.title",
          imageUrl: "$recipe.imageUrl",
          categoryName: { $arrayElemAt: ["$category.name", 0] },
          authorName: { $arrayElemAt: ["$author.name", 0] },
          averageRating: { $round: ["$averageRating", 1] },
          reviewCount: 1,
        },
      },
    ]);

    const [recipes, approvedCount] = await Promise.all([
      rankings,
      Recipe.countDocuments({ status: "approved" }),
    ]);
    res.json({ data: recipes, approvedCount });
  } catch (error) {
    next(error);
  }
};
