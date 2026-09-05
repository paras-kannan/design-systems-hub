import { getCatalog } from "@/lib/catalog";
import { Hero } from "@/components/Hero";
import styles from "./page.module.css";

export default function Home() {
  const featuredIds = [
    "carbon",
    "github-primer",
    "aws-cloudscape-design-system",
    "adobe-spectrum",
    "fluent-ui",
    "atlassian-design-system",
    "shopify-polaris",
    "patternfly",
    "google-material-design",
    "alibaba-ant-design",
    "amplify-ui",
    "apple-developer-design-guidelines",
    "chakra-ui",
    "gov-uk-design-system",
    "radix",
    "salesforce-lightning-design-system",
    "shadcn-ui",
  ];
  const catalog = getCatalog();
  const featuredSystems = featuredIds
    .map((id) => catalog.find((system) => system.id === id))
    .filter((system) => system !== undefined)
    .map(({ id, name, company, logo_path }) => ({
      id,
      name,
      company,
      logo_path,
    }));

  return (
    <main className={styles.main}>
      <Hero systems={featuredSystems} />
    </main>
  );
}
