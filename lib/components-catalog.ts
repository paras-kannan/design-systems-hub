export type ComponentCategory =
  | "Forms"
  | "Media"
  | "Labels"
  | "Layout"
  | "Loading"
  | "Messaging"
  | "Navigation"
  | "Overlays"
  | "Status"
  | "Data"
  | "Primitives"
  | "Tooling";

export type ComponentSpecimenType =
  | "accordion"
  | "alert"
  | "avatar"
  | "avatar-group"
  | "badge"
  | "breadcrumb"
  | "button"
  | "calendar"
  | "card"
  | "checkbox"
  | "code"
  | "combobox"
  | "dialog"
  | "divider"
  | "drawer"
  | "dropdown-menu"
  | "empty-state"
  | "file-upload"
  | "focus-ring"
  | "form"
  | "grid"
  | "icon"
  | "image"
  | "inline-edit"
  | "link"
  | "list"
  | "logo"
  | "menu"
  | "page"
  | "page-header"
  | "pagination"
  | "panel"
  | "progress"
  | "radio"
  | "search"
  | "select"
  | "skeleton"
  | "slider"
  | "spinner"
  | "stepper"
  | "switch"
  | "table"
  | "tabs"
  | "tag"
  | "text-area"
  | "text-input"
  | "time-picker"
  | "toast"
  | "tooltip";

export type CatalogComponent = {
  name: string;
  slug: string;
  category: ComponentCategory;
  specimenType: ComponentSpecimenType;
  description: string;
  systemCount: number;
  aliases?: string[];
};

function component(
  category: ComponentCategory,
  name: string,
  slug: string,
  specimenType: ComponentSpecimenType,
  systemCount: number,
  description: string,
  aliases?: string[],
): CatalogComponent {
  return { category, name, slug, specimenType, systemCount, description, aliases };
}

export const componentsCatalog: CatalogComponent[] = [
  component("Forms", "Button", "button", "button", 146, "Triggers an action, submits a form, or confirms a choice.", ["Action", "CTA", "Pressable"]),
  component("Forms", "Checkbox", "checkbox", "checkbox", 132, "Lets people select one or more independent options."),
  component("Forms", "Text field", "text-field", "text-input", 130, "Accepts a short line of typed text."),
  component("Forms", "Radio", "radio", "radio", 124, "Lets people choose one option from a set."),
  component("Forms", "Select", "select", "select", 120, "Lets people choose from a list of options."),
  component("Forms", "Search", "search", "search", 116, "Finds content by keyword or query."),
  component("Forms", "Switch", "switch", "switch", 104, "Turns a single setting on or off.", ["Toggle"]),
  component("Forms", "Text area", "text-area", "text-area", 99, "Accepts longer, multi-line text.", ["Comment"]),
  component("Forms", "Form", "form", "form", 96, "Groups fields, labels, help text, and validation."),
  component("Forms", "Date picker", "date-picker", "calendar", 88, "Lets people choose a date.", ["Calendar"]),
  component("Forms", "Time picker", "time-picker", "time-picker", 38, "Lets people choose a time."),
  component("Forms", "Dropdown menu", "dropdown-menu", "dropdown-menu", 86, "Reveals actions or options from a trigger."),
  component("Forms", "Combobox", "combobox", "combobox", 74, "Combines text entry with suggested options."),
  component("Forms", "File upload", "file-upload", "file-upload", 72, "Accepts files by browse, drag, or drop."),
  component("Forms", "Slider", "slider", "slider", 64, "Adjusts a numeric value along a track.", ["Range"]),
  component("Forms", "Focus ring", "focus-ring", "focus-ring", 58, "Shows which element currently has keyboard focus."),

  component("Media", "Icon", "icon", "icon", 112, "Represents an action, status, object, or idea.", ["Object"]),
  component("Media", "Avatar", "avatar", "avatar", 92, "Represents a user, team, or entity."),
  component("Media", "Avatar group", "avatar-group", "avatar-group", 65, "Shows multiple avatars as a compact group."),
  component("Media", "Image", "image", "image", 58, "Displays visual media with predictable sizing."),
  component("Media", "Logo", "logo", "logo", 46, "Represents a brand, product, or app."),
  component("Media", "Tile", "tile", "card", 34, "Frames an item, asset, or shortcut as a compact surface."),

  component("Labels", "Badge", "badge", "badge", 98, "Shows counts, tallies, or short status values.", ["Lozenge", "Date label"]),
  component("Labels", "Tag", "tag", "tag", 92, "Labels objects for recognition, filtering, or navigation.", ["Tag group", "Inline"]),

  component("Layout", "Card", "card", "card", 118, "Groups related content and actions in one surface.", ["Box"]),
  component("Layout", "Accordion", "accordion", "accordion", 89, "Stacks related content behind expandable headings."),
  component("Layout", "Divider", "divider", "divider", 84, "Separates related sections or choices.", ["Bleed"]),
  component("Layout", "Page header", "page-header", "page-header", 66, "Defines a page's title, context, and actions."),
  component("Layout", "Panel", "panel", "panel", 57, "Displays contextual content beside a main view.", ["App provider"]),
  component("Layout", "Page", "page", "page", 45, "Organizes a full view into regions and columns."),

  component("Loading", "Spinner", "spinner", "spinner", 107, "Signals indeterminate loading."),
  component("Loading", "Skeleton", "skeleton", "skeleton", 94, "Reserves space while content loads."),
  component("Loading", "Progress bar", "progress-bar", "progress", 82, "Communicates completion for a known process.", ["Progress", "Motion"]),

  component("Messaging", "Alert", "alert", "alert", 108, "Calls attention to important information.", ["Banner", "Inline message", "Section message"]),
  component("Messaging", "Toast", "toast", "toast", 82, "Confirms a short-lived result without interrupting flow.", ["Flag"]),
  component("Messaging", "Empty state", "empty-state", "empty-state", 69, "Explains why no content is available and what to do next."),

  component("Navigation", "Link", "link", "link", 138, "Takes people to another page, place, or resource.", ["Anchor"]),
  component("Navigation", "Tabs", "tabs", "tabs", 108, "Switches between related views in place."),
  component("Navigation", "Breadcrumbs", "breadcrumbs", "breadcrumb", 91, "Shows location in a hierarchy and links to parents."),
  component("Navigation", "Menu", "menu", "menu", 88, "Lists actions or navigation choices."),
  component("Navigation", "Pagination", "pagination", "pagination", 76, "Splits large result sets across pages."),
  component("Navigation", "Navigation system", "navigation-system", "menu", 54, "Provides the app's primary navigation structure."),

  component("Overlays", "Tooltip", "tooltip", "tooltip", 95, "Reveals brief contextual content near a trigger.", ["Popup", "Inline dialog", "Spotlight"]),
  component("Overlays", "Dialog", "dialog", "dialog", 74, "Opens contextual content above the current view.", ["Modal dialog", "Portal", "Blanket"]),
  component("Overlays", "Drawer", "drawer", "drawer", 52, "Slides in a side panel for secondary work."),

  component("Status", "Progress indicator", "progress-indicator", "stepper", 58, "Shows where someone is in a journey.", ["Progress tracker", "Stepper"]),

  component("Data", "Table", "table", "table", 99, "Arranges data into rows and columns for comparison.", ["Dynamic table", "Table tree"]),
  component("Data", "List", "list", "list", 96, "Arranges related items in a scannable sequence.", ["Stack"]),
  component("Data", "Code", "code", "code", 64, "Displays code snippets or inline technical text.", ["CSS reset", "Storybook addon"]),
  component("Data", "Heading", "heading", "text-input", 51, "Displays text at a meaningful hierarchy level.", ["Text"]),
  component("Data", "Inline edit", "inline-edit", "inline-edit", 44, "Switches between read and edit states in place."),
  component("Data", "Visually hidden", "visually-hidden", "focus-ring", 23, "Keeps content available to assistive technology."),

  component("Primitives", "Grid", "grid", "grid", 62, "Arranges content across rows and columns.", ["Flex", "Responsive"]),
  component("Tooling", "Design tokens", "design-tokens", "tag", 84, "Stores named design decisions for reuse."),
];

export function getComponentsCatalog(): CatalogComponent[] {
  return componentsCatalog;
}
