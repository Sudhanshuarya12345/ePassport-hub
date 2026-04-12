export const COUNTRY_CODE_OPTIONS = [
  { value: "+213", label: "Algeria (+213)" },
  { value: "+54", label: "Argentina (+54)" },
  { value: "+61", label: "Australia (+61)" },
  { value: "+43", label: "Austria (+43)" },
  { value: "+973", label: "Bahrain (+973)" },
  { value: "+880", label: "Bangladesh (+880)" },
  { value: "+375", label: "Belarus (+375)" },
  { value: "+32", label: "Belgium (+32)" },
  { value: "+55", label: "Brazil (+55)" },
  { value: "+359", label: "Bulgaria (+359)" },
  { value: "+855", label: "Cambodia (+855)" },
  { value: "+1", label: "Canada (+1)" },
  { value: "+56", label: "Chile (+56)" },
  { value: "+86", label: "China (+86)" },
  { value: "+57", label: "Colombia (+57)" },
  { value: "+385", label: "Croatia (+385)" },
  { value: "+420", label: "Czech Republic (+420)" },
  { value: "+45", label: "Denmark (+45)" },
  { value: "+20", label: "Egypt (+20)" },
  { value: "+372", label: "Estonia (+372)" },
  { value: "+358", label: "Finland (+358)" },
  { value: "+33", label: "France (+33)" },
  { value: "+49", label: "Germany (+49)" },
  { value: "+30", label: "Greece (+30)" },
  { value: "+852", label: "Hong Kong (+852)" },
  { value: "+36", label: "Hungary (+36)" },
  { value: "+91", label: "India (+91)" },
  { value: "+62", label: "Indonesia (+62)" },
  { value: "+98", label: "Iran (+98)" },
  { value: "+964", label: "Iraq (+964)" },
  { value: "+353", label: "Ireland (+353)" },
  { value: "+972", label: "Israel (+972)" },
  { value: "+39", label: "Italy (+39)" },
  { value: "+81", label: "Japan (+81)" },
  { value: "+962", label: "Jordan (+962)" },
  { value: "+254", label: "Kenya (+254)" },
  { value: "+965", label: "Kuwait (+965)" },
  { value: "+856", label: "Laos (+856)" },
  { value: "+371", label: "Latvia (+371)" },
  { value: "+961", label: "Lebanon (+961)" },
  { value: "+60", label: "Malaysia (+60)" },
  { value: "+52", label: "Mexico (+52)" },
  { value: "+212", label: "Morocco (+212)" },
  { value: "+95", label: "Myanmar (+95)" },
  { value: "+977", label: "Nepal (+977)" },
  { value: "+31", label: "Netherlands (+31)" },
  { value: "+64", label: "New Zealand (+64)" },
  { value: "+234", label: "Nigeria (+234)" },
  { value: "+47", label: "Norway (+47)" },
  { value: "+968", label: "Oman (+968)" },
  { value: "+92", label: "Pakistan (+92)" },
  { value: "+51", label: "Peru (+51)" },
  { value: "+63", label: "Philippines (+63)" },
  { value: "+48", label: "Poland (+48)" },
  { value: "+351", label: "Portugal (+351)" },
  { value: "+974", label: "Qatar (+974)" },
  { value: "+40", label: "Romania (+40)" },
  { value: "+7", label: "Russia (+7)" },
  { value: "+966", label: "Saudi Arabia (+966)" },
  { value: "+65", label: "Singapore (+65)" },
  { value: "+421", label: "Slovakia (+421)" },
  { value: "+386", label: "Slovenia (+386)" },
  { value: "+27", label: "South Africa (+27)" },
  { value: "+82", label: "South Korea (+82)" },
  { value: "+34", label: "Spain (+34)" },
  { value: "+94", label: "Sri Lanka (+94)" },
  { value: "+46", label: "Sweden (+46)" },
  { value: "+41", label: "Switzerland (+41)" },
  { value: "+886", label: "Taiwan (+886)" },
  { value: "+66", label: "Thailand (+66)" },
  { value: "+90", label: "Turkey (+90)" },
  { value: "+971", label: "United Arab Emirates (+971)" },
  { value: "+44", label: "United Kingdom (+44)" },
  { value: "+1", label: "USA (+1)" },
  { value: "+380", label: "Ukraine (+380)" },
  { value: "+84", label: "Vietnam (+84)" },
];

export const normalizePhoneDigits = (value) =>
  String(value || "").replace(/\D/g, "");

export const formatInternationalPhone = (countryCode, localNumber) => {
  const code = String(countryCode || "").trim();
  const digits = normalizePhoneDigits(localNumber);

  if (!code || !digits) return "";
  return `${code}${digits}`;
};

export const isValidInternationalPhone = (value) => {
  return /^\+[1-9]\d{6,14}$/.test(String(value || "").trim());
};

export const splitInternationalPhone = (value, fallbackCode = "+91") => {
  const normalized = String(value || "").trim();

  if (!normalized) {
    return { countryCode: fallbackCode, localNumber: "" };
  }

  const allCodes = Array.from(
    new Set(COUNTRY_CODE_OPTIONS.map((opt) => opt.value)),
  ).sort((a, b) => b.length - a.length);

  for (const code of allCodes) {
    if (normalized.startsWith(code) && normalized.length > code.length) {
      return {
        countryCode: code,
        localNumber: normalizePhoneDigits(normalized.slice(code.length)),
      };
    }
  }

  const match = normalized.match(/^(\+\d{1,4})(\d{4,14})$/);
  if (match) {
    return {
      countryCode: match[1],
      localNumber: normalizePhoneDigits(match[2]),
    };
  }

  return {
    countryCode: fallbackCode,
    localNumber: normalizePhoneDigits(normalized),
  };
};
