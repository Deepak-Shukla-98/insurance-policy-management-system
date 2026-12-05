
import { z } from "zod";
import { parse, isValid, format } from "date-fns";

// Converts empty CSV values into undefined.
const optionalString = z.preprocess(
  (value) => {
    if (value === undefined || value === null) {
      return undefined;
    }

    const result = String(value).trim();
    return result || undefined;
  },
  z.string().optional()
);

// Converts CSV numeric strings into numbers.
const optionalNumber = z.preprocess(
  (value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return undefined;
    }

    return Number(value);
  },
  z.number().finite().optional()
);

// Parses supported date formats and returns a Date object.
const optionalDate = z.preprocess(
  (value) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return undefined;
    }

    const input = String(value).trim();

    const formats = [
      { pattern: /^\d{4}-\d{1,2}-\d{1,2}$/, format: "yyyy-M-d" },
      { pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/, format: "M/d/yyyy" },
    ];

    for (const dateFormat of formats) {
      if (!dateFormat.pattern.test(input)) {
        continue;
      }

      const parsedDate = parse(
        input,
        dateFormat.format,
        new Date(2000, 0, 1)
      );

      if (isValid(parsedDate)) {
        return parsedDate;
      }
    }

    return input;
  },
  z.date().optional()
);

// Normalizes DOB into YYYY-MM-DD.
const dobSchema = z.string()
  .trim()
  .min(1, "dob is required")
  .transform((value, context) => {
    const formats = [
      { pattern: /^\d{4}-\d{1,2}-\d{1,2}$/, format: "yyyy-M-d" },
      { pattern: /^\d{1,2}\/\d{1,2}\/\d{4}$/, format: "M/d/yyyy" },
    ];

    for (const dateFormat of formats) {
      if (!dateFormat.pattern.test(value)) {
        continue;
      }

      const parsedDate = parse(
        value,
        dateFormat.format,
        new Date(2000, 0, 1)
      );

      if (isValid(parsedDate)) {
        return format(parsedDate, "yyyy-MM-dd");
      }
    }

    context.addIssue({
      code: "custom",
      message: `Invalid DOB format or date: ${value}`,
    });

    return z.NEVER;
  });

// Schema for one CSV row.
const importRowSchema = z.object({
  agent: z.string().trim().min(1, "agent is required"),

  policy_number: z.string().trim().min(1, "policy_number is required"),

  firstname: z.string().trim().min(1, "firstname is required"),

  dob: dobSchema,

  phone: z.string().trim().min(1, "phone is required"),

  account_name: z.string().trim().min(1, "account_name is required"),

  account_type: z.string().trim().min(1, "account_type is required"),

  company_name: z.string().trim().min(1, "company_name is required"),

  category_name: z.string().trim().min(1, "category_name is required"),

  email: optionalString,
  gender: optionalString,
  address: optionalString,
  city: optionalString,
  state: optionalString,
  zip: optionalString,
  userType: optionalString,

  policy_mode: optionalNumber,
  premium_amount: optionalNumber,

  policy_type: optionalString,
  producer: optionalString,
  csr: optionalString,

  policy_start_date: optionalDate,
  policy_end_date: optionalDate,
});

// Validates and transforms one CSV row.
const transformImportRow = (row) => {
  const result = importRowSchema.safeParse(row);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const field = issue.path.join(".");
      return `${field}: ${issue.message}`;
    });

    throw new Error(errors.join("; "));
  }

  const data = result.data;

  return {
    agentName: data.agent,

    userData: {
      firstName: data.firstname,
      dob: data.dob,
      phone: data.phone,
      email: data.email,
      gender: data.gender,
      address: data.address,
      city: data.city,
      state: data.state,
      zipCode: data.zip,
      userType: data.userType,
    },

    accountName: data.account_name,
    accountType: data.account_type,

    companyName: data.company_name,
    categoryName: data.category_name,

    policyData: {
      policyNumber: data.policy_number,
      policyMode: data.policy_mode,
      policyType: data.policy_type,
      producer: data.producer,
      csr: data.csr,
      premiumAmount: data.premium_amount,
      policyStartDate: data.policy_start_date,
      policyEndDate: data.policy_end_date,
    },
  };
};

export default transformImportRow;
