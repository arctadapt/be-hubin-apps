const { 
  getCategories, 
  getCategoriesById,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllJobs,
  getJobById, 
  createJob,
  createJobQuestions,
  updateJob,
  updateJobQuestions,
  deleteJob,
  deleteJobQuestion,
  createApplyService,
  getApplyByUserService,
  getApplyByJobService,
  updateApplyStatus,
  getApplyByJobUserDetailService,
  deleteUserAnswerService,
  deleteApplyDocumentService,
  deleteApplyService,
  toggleJobWishlistService,
  getWishlistService
} = require('../services/LokerService');
const { getPaginationMeta } = require('../utils/Pagination');
let self = {};

self.getAllCategories = async (req, res, next) => {
  try {
    const { rows, count } = await getCategories(req.query);
    res.sendSuccess(rows, 'Categories fetched successfully', 200, getPaginationMeta(req.query, count));
   } catch (error) {
        next(error);
    }
}

self.getCategoryById = async (req, res, next) => {
  try {
    const categoriesId = req.params.id;
    const categories = await getCategoriesById(categoriesId);
    res.sendSuccess(categories, 'Category fetched successfully');
  } catch (error) {
    next(error);
  }
}

self.storeCategory = async (req, res, next) => {
  try {
    const user = req.user;
    const payload = {
      ...req.body,
      user_id: user.id,
    };
    const category = await createCategory(user, payload, req.transaction);
    res.sendSuccess(category, "Category created successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.updateCategory = async (req, res, next) => {
  try {
    const result = await updateCategory(
      req.user,
      req.category,
      req.body,
      req.transaction
    );
    res.sendSuccess(result, "Category updated successfully");
  } catch (error) {
    next(error);
  }
}

self.deleteCategory = async (req, res, next) => {
  try {
    const softDelete = await deleteCategory(
      req.user,
      req.category,
      req.transaction
    );
    res.sendSuccess(softDelete, "Category deleted successfully");
  } catch (error) {
    next(error);
  }
}

self.getAllJobs = async (req, res, next) => {
  try {
    const { rows, count } = await getAllJobs(req.query);
    res.sendSuccess(rows, 'Jobs fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
}

self.getJobsById = async (req, res, next) => {
  try {
    const jobId = req.params.id;
    const job = await getJobById(jobId);
    res.sendSuccess(job, 'Job fetched successfully');
  } catch (error) {
    next(error);
  }
}

self.storeJob = async (req, res, next) => {
  try {
    const user = req.user;
    const payload = {
      ...req.body,
      user_id: user.id,
    };
    const job = await createJob(user, payload, req.transaction);
    res.sendSuccess(job, "Job created successfully", 201);
  } catch (error) {
    next(error);
  }
}

self.storeJobQuestion = async (req, res, next) => {
  try {
    const { questions } = req.body;
    const jobId = req.params.jobId;

    const created = await createJobQuestions(
      req.user,
      jobId, 
      questions, 
      req.transaction
    );
    res.sendSuccess(created, "Questions created successfully", 201);
  } catch (error) {
    next(error);
  }
}

self.updateJob = async (req, res, next) => {
  try {
    const result = await updateJob(
      req.user,
      req.job,
      req.body,
      req.transaction
    );
    res.sendSuccess(result, "Job updated successfully");
  } catch (error) {
    next(error);
  }
}

self.updateJobQuestions = async (req, res, next) => {
  try {
    const updated = await updateJobQuestions(
      req.user,
      req.jobQuestion,        
      req.body,
      req.transaction
    );

    res.sendSuccess(updated, "Job question updated successfully");
  } catch (error) {
    next(error);
  }
};

self.deleteJob = async (req, res, next) => {
  try {
    const deleted = await deleteJob(
      req.user, 
      req.job, 
      req.transaction
    );
    res.sendSuccess(deleted, "Job deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.deleteJobQuestion = async (req, res, next) => {
  try {
    const deleted = await deleteJobQuestion(
      req.user,
      req.jobQuestion, 
      req.transaction
    );
    res.sendSuccess(deleted, "Job question deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.createApply = async (req, res, next) => {
  const { user_answers, documents } = req.body;
  const { job, user } = req

  try {
    const payload = {
      job,
      user_answers,
      documents,
    };

   const result = await createApplyService(user, payload, req.transaction);

   res.sendSuccess(result, 'Successfully create apply', 201)
  } catch (error) {
    next(error);
  }
};

self.getApplyByUserId = async (req, res, next) => {
  try {
    const { rows, count } = await getApplyByUserService(req.user, req.query, req.transaction);
    res.sendSuccess(rows, 'Apply data retrieved successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
}

self.getApplyByJobId = async (req, res, next) => {
  try {
    const { rows, count } = await getApplyByJobService(req.job, req.query, req.transaction);
    res.sendSuccess(rows, 'Apply data retrieved successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
}

self.getApplyByJobIdAndUserId = async (req, res, next) => {
  try {
    const result = await getApplyByJobUserDetailService(req.jobData, req.userData, req.transaction);
    res.sendSuccess(result, 'Apply data retrieved successfully');
  } catch (error) {
    next(error);
  }
}

self.updateApplyStatus = async (req, res, next) => {
  try {
    const result = await updateApplyStatus(
      req.user,
      req.apply,
      req.body.status,
      req.transaction
    );
    res.sendSuccess(result, 'Apply status updated successfully');
  } catch (error) {
    next(error);
  }
}

self.deleteUserAnswer = async (req, res, next) => {
  try {
    const result = await deleteUserAnswerService(
      req.apply,
      req.question,
      req.transaction
    );
    res.sendSuccess(result, 'Apply data deleted successfully');
  } catch (error) {
    next(error);
  }
}

self.deleteApplyDocument = async (req, res, next) => {
  try {
    const result = await deleteApplyDocumentService(
      req.apply,
      req.document,
      req.transaction
    );
    res.sendSuccess(result, 'Apply data deleted successfully');
  } catch (error) {
    next(error);
  }
}

self.deleteApply = async (req, res, next) => {
  try {
    const result = await deleteApplyService(req.apply, req.transaction);
    res.sendSuccess(result, 'Apply data deleted successfully');
  } catch (error) {
    next(error);
  }
}

self.toggleJobWishlist = async (req, res, next) => {
  try {
    const result = await toggleJobWishlistService(req.user, req.job, req.transaction);
    res.sendSuccess(result, 'Wishlist data updated successfully');
  } catch (error) {
    next(error);
  }
}

self.getWishlist = async (req, res, next) => {
  try {
    const { rows, count } = await getWishlistService(req.user, req.query, req.transaction);
    res.sendSuccess(rows, 'Wishlist data retrieved successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
}

module.exports = self;