const { where } = require('sequelize');
const { User, Company } = require('../models');
const { createUserActivity } = require('./UserActivityService');

let self = {};

self.getUserWithCompany = async ( id, transaction ) => {
  return await User.findOne({
    include: {
      association: "company",
      where: {
        user_id: id,
      },
      attributes: [
        "id",
        "company_name",
        "company_logo",
        "description",
        "location",
      ],
    },
    transaction
  });
};

self.updateCompanyProfile = async (company, companyData, user, transaction) => {
  const previousCompanyLogo = company.company_logo;

  await company.update(companyData, { transaction });

  const activityPayload = {
    user_id: user.id, 
    activity_name: `Updated company profile for "${company.company_name}"`,
  };

  await createUserActivity(activityPayload, transaction);

  return { updatedCompany: company, previousCompanyLogo };
};

module.exports = self;