import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  ...nextVitals,
  {
    // These four rules arrived with the React 19 lint set. The code they flag predates them and
    // works today. They are warnings until each case is reviewed (see docs/BASELINE_AUDIT.md),
    // so CI still fails on real errors without forcing a rewrite of working animation code.
    rules: {
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
    },
  },
  { ignores: [".next/**", "node_modules/**", "coverage/**", "next-env.d.ts"] },
];

export default config;
