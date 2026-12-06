import transformImportRow from "../services/import/row-transform.service.js";

describe("transformImportRow", () => {
  const validRow = {
    agent: "John Agent",
    policy_number: "POL-001",
    firstname: "Alice",
    dob: "1/15/1990",
    phone: "9876543210",
    account_name: "ABC Account",
    account_type: "Individual",
    company_name: "ABC Insurance",
    category_name: "Health",

    email: "alice@example.com",
    gender: "Female",
    address: "123 Main Street",
    city: "Delhi",
    state: "Delhi",
    zip: "110001",
    userType: "Individual",

    policy_mode: "1",
    premium_amount: "5000",

    policy_type: "Health",
    producer: "Producer A",
    csr: "CSR A",

    policy_start_date: "2026-01-01",
    policy_end_date: "2027-01-01",
  };

  test("should transform a valid CSV row", () => {
    const result = transformImportRow(validRow);

    expect(result).toEqual({
      agentName: "John Agent",

      userData: {
        firstName: "Alice",
        dob: "1990-01-15",
        phone: "9876543210",
        email: "alice@example.com",
        gender: "Female",
        address: "123 Main Street",
        city: "Delhi",
        state: "Delhi",
        zipCode: "110001",
        userType: "Individual",
      },

      accountName: "ABC Account",
      accountType: "Individual",

      companyName: "ABC Insurance",
      categoryName: "Health",

      policyData: {
        policyNumber: "POL-001",
        policyMode: 1,
        policyType: "Health",
        producer: "Producer A",
        csr: "CSR A",
        premiumAmount: 5000,
        policyStartDate: new Date(2026, 0, 1),
        policyEndDate: new Date(2027, 0, 1),
      },
    });
  });

  test("should normalize DOB from YYYY-MM-DD format", () => {
    const result = transformImportRow({
      ...validRow,
      dob: "1990-1-15",
    });

    expect(result.userData.dob).toBe("1990-01-15");
  });

  test("should trim whitespace from string fields", () => {
    const result = transformImportRow({
      ...validRow,
      agent: "  John Agent  ",
      firstname: "  Alice  ",
      policy_number: "  POL-001  ",
    });

    expect(result.agentName).toBe("John Agent");
    expect(result.userData.firstName).toBe("Alice");
    expect(result.policyData.policyNumber).toBe("POL-001");
  });

  test("should convert empty optional values to undefined", () => {
    const result = transformImportRow({
      ...validRow,
      email: "",
      gender: " ",
      policy_type: "",
      policy_mode: "",
      premium_amount: "",
      policy_start_date: "",
      policy_end_date: "",
    });

    expect(result.userData.email).toBeUndefined();
    expect(result.userData.gender).toBeUndefined();
    expect(result.policyData.policyType).toBeUndefined();
    expect(result.policyData.policyMode).toBeUndefined();
    expect(result.policyData.premiumAmount).toBeUndefined();
    expect(result.policyData.policyStartDate).toBeUndefined();
    expect(result.policyData.policyEndDate).toBeUndefined();
  });

  test("should reject when a required field is missing", () => {
    const invalidRow = { ...validRow };
    delete invalidRow.policy_number;

    expect(() => transformImportRow(invalidRow)).toThrow(
      "policy_number: Invalid input",
    );
  });

  test("should reject an invalid DOB", () => {
    expect(() =>
      transformImportRow({
        ...validRow,
        dob: "31/31/1990",
      }),
    ).toThrow("Invalid DOB format or date");
  });

  test("should reject an invalid policy date", () => {
    expect(() =>
      transformImportRow({
        ...validRow,
        policy_start_date: "not-a-date",
      }),
    ).toThrow();
  });

  test("should reject a non-numeric premium amount", () => {
    expect(() =>
      transformImportRow({
        ...validRow,
        premium_amount: "not-a-number",
      }),
    ).toThrow("premium_amount: Invalid input");
  });

  test("should transform Excel dates with two-digit years", () => {
    const result = transformImportRow({
      ...validRow,
      dob: "2/11/60",
      policy_start_date: "11/2/18",
      policy_end_date: "11/2/19",
    });

    expect(result.userData.dob).toBe("1960-02-11");

    expect(result.policyData.policyStartDate).toEqual(new Date(2018, 10, 2));

    expect(result.policyData.policyEndDate).toEqual(new Date(2019, 10, 2));
  });
});
