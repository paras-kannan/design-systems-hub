import { getCatalog } from "@/lib/catalog";
import { Hero } from "@/components/Hero";
import { InsideCodexSection } from "@/components/InsideCodexSection";
import { InsideDesignSystemSection } from "@/components/InsideDesignSystemSection";
import { FeaturedSystemsSection } from "@/components/FeaturedSystemsSection";

const editorialFeaturedIds = [
  "github-primer", "adobe-spectrum", "shopify-polaris", "carbon", "google-material-design",
  "atlassian-design-system", "fluent-ui", "aws-cloudscape-design-system", "patternfly",
  "salesforce-lightning-design-system", "gov-uk-design-system", "gitlab-design-system-pajamas",
];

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
    "gitlab-design-system-pajamas",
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
  const editorialFeaturedSystems = editorialFeaturedIds
    .map((id) => catalog.find((system) => system.id === id))
    .filter((system) => system !== undefined);

  return (
    <main className="paper">
      <Hero systems={featuredSystems} />
      <InsideCodexSection
        systems={catalog}
      />
      <FeaturedSystemsSection systems={editorialFeaturedSystems} totalCount={catalog.length} />
      <InsideDesignSystemSection />
    </main>
  );
}
