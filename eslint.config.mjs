import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next 16 já exporta flat config — o FlatCompat antigo quebrava
// ("property 'react' closes the circle") e o lint não rodava.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Aviso, não erro: os usos atuais são padrões válidos (flag de montagem p/
      // portal/SSR, matchMedia/localStorage no mount, reset quando a prop muda).
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores(["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
