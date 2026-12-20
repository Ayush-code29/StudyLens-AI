
export const PLAN_LIMITS = {
  FREE: {
    STUDY_AI: {
      limit: 20,
      period: "DAY",
      enabled: true
    },

    YOUTUBE_LECTURE: {
      limit: 3,
      period: "MONTH",
      enabled: true
    },

    PDF_AI: {
      limit: 0,
      period: "MONTH",
      enabled: false
    }
  },

  PRO: {
    STUDY_AI: {
      limit: null,
      period: "DAY",
      enabled: true
    },

    YOUTUBE_LECTURE: {
      limit: null,
      period: "MONTH",
      enabled: true
    },

    PDF_AI: {
      limit: null,
      period: "MONTH",
      enabled: true
    }
  }
};

export const PLAN_DETAILS = {
  FREE: {
    name: "Free",
    price: 0,
    currency: "INR"
  },

  PRO_MONTHLY: {
    name: "Pro Monthly",
    price: 99,
    currency: "INR"
  },

  PRO_LIFETIME: {
    name: "Pro Lifetime",
    price: 499,
    currency: "INR"
  }
};
