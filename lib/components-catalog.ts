import { getVerifiedSystemCount } from "./component-relationships";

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
  searchTerms?: string[];
  relatedComponents?: string[];
};

function component(
  category: ComponentCategory,
  name: string,
  slug: string,
  specimenType: ComponentSpecimenType,
  systemCount: number,
  description: string,
  searchTerms: string[] = [],
  relatedComponents: string[] = [],
): CatalogComponent {
  return { category, name, slug, specimenType, systemCount, description, searchTerms, relatedComponents };
}

export const componentsCatalog: CatalogComponent[] = [
  component("Forms", "Button", "button", "button", 146, "Triggers an action, submits a form, or confirms a choice."),
  component("Forms", "Checkbox", "checkbox", "checkbox", 132, "Lets people select one or more independent options."),
  component("Forms", "Text field", "text-field", "text-input", 130, "Accepts a short line of typed text.", ["text input", "input"]),
  component("Forms", "Radio", "radio", "radio", 124, "Lets people choose one option from a set of mutually exclusive choices."),
  component("Forms", "Select", "select", "select", 120, "Lets people choose one option from a list."),
  component("Forms", "Search", "search", "search", 116, "Finds content by keyword or query."),
  component("Forms", "Switch", "switch", "switch", 104, "Lets people turn a setting or option on or off.", ["toggle", "toggle switch"], ["Checkbox"]),
  component("Forms", "Text area", "text-area", "text-area", 99, "Accepts longer, multi-line text."),
  component("Forms", "Form", "form", "form", 96, "Groups fields, labels, help text, and validation for submission."),
  component("Forms", "Date picker", "date-picker", "calendar", 88, "Lets people choose a date.", ["calendar"]),
  component("Forms", "Time picker", "time-picker", "time-picker", 38, "Lets people choose a time."),
  component("Forms", "Dropdown menu", "dropdown-menu", "dropdown-menu", 86, "Reveals actions or options from a trigger.", ["dropdown"]),
  component("Forms", "Combobox", "combobox", "combobox", 74, "Combines text entry with suggested options.", ["combo box"]),
  component("Forms", "File upload", "file-upload", "file-upload", 72, "Lets people select or drop files for upload."),
  component("Forms", "Slider", "slider", "slider", 64, "Lets people adjust a numeric value along a range.", ["range"]),
  component("Forms", "Focus ring", "focus-ring", "focus-ring", 58, "Shows which element currently has keyboard focus.", ["focus indicator"]),

  component("Media", "Icon", "icon", "icon", 112, "Represents an action, status, object, or idea."),
  component("Media", "Avatar", "avatar", "avatar", 92, "Represents a user, team, or entity."),
  component("Media", "Avatar group", "avatar-group", "avatar-group", 65, "Represents multiple users, teams, or entities together."),
  component("Media", "Image", "image", "image", 58, "Displays visual media in an interface."),
  component("Media", "Logo", "logo", "logo", 46, "Identifies a brand, product, or app."),
  component("Media", "Tile", "tile", "card", 34, "Presents an item or shortcut as a selectable surface.", [], ["Card"]),

  component("Labels", "Badge", "badge", "badge", 98, "Communicates a count, status, or short attribute.", ["lozenge"], ["Tag"]),
  component("Labels", "Tag", "tag", "tag", 92, "Labels objects for recognition, filtering, or navigation.", ["tag group"], ["Badge"]),

  component("Layout", "Card", "card", "card", 118, "Groups related content and actions in one surface."),
  component("Layout", "Accordion", "accordion", "accordion", 89, "Lets people expand and collapse sections of related content.", ["disclosure", "collapsible"]),
  component("Layout", "Divider", "divider", "divider", 84, "Separates related sections or choices."),
  component("Layout", "Page header", "page-header", "page-header", 66, "Introduces a page with title, context, and actions."),
  component("Layout", "Panel", "panel", "panel", 57, "Presents supporting content beside or within a main view.", [], ["Page"]),
  component("Layout", "Page", "page", "page", 45, "Organizes a full screen into regions for content and actions.", [], ["Panel"]),

  component("Loading", "Spinner", "spinner", "spinner", 107, "Signals indeterminate loading."),
  component("Loading", "Skeleton", "skeleton", "skeleton", 94, "Reserves space while content loads."),
  component("Loading", "Progress bar", "progress-bar", "progress", 82, "Communicates completion for a known process.", ["progress"]),

  component("Messaging", "Alert", "alert", "alert", 108, "Calls attention to important information that needs awareness or action.", ["banner", "inline message", "section message"]),
  component("Messaging", "Toast", "toast", "toast", 82, "Confirms a short-lived result without interrupting the current task.", ["flag"]),
  component("Messaging", "Empty state", "empty-state", "empty-state", 69, "Explains why no content is available and what to do next."),

  component("Navigation", "Link", "link", "link", 138, "Takes people to another page, place, or resource.", ["anchor"]),
  component("Navigation", "Tabs", "tabs", "tabs", 108, "Organizes related content into views people can switch between."),
  component("Navigation", "Breadcrumbs", "breadcrumbs", "breadcrumb", 91, "Shows location within a hierarchy and provides navigation back through it.", ["breadcrumb"]),
  component("Navigation", "Menu", "menu", "menu", 88, "Lists actions or navigation choices."),
  component("Navigation", "Pagination", "pagination", "pagination", 76, "Splits large result sets across pages."),
  component("Navigation", "Navigation system", "navigation-system", "menu", 54, "Provides primary movement between major areas of a product."),

  component("Overlays", "Tooltip", "tooltip", "tooltip", 95, "Provides brief contextual information about an element.", [], ["Dialog"]),
  component("Overlays", "Dialog", "dialog", "dialog", 74, "Presents focused content and actions above the current interface.", ["modal", "modal dialog"], ["Tooltip"]),
  component("Overlays", "Drawer", "drawer", "drawer", 52, "Presents secondary content or actions in a side panel."),

  component("Status", "Progress indicator", "progress-indicator", "stepper", 58, "Shows progress through a multi-step process.", ["progress tracker", "stepper"], ["Progress bar"]),

  component("Data", "Table", "table", "table", 99, "Organizes structured information into rows and columns for scanning and comparison.", ["data table", "dynamic table"], ["List"]),
  component("Data", "List", "list", "list", 96, "Arranges related items in a scannable sequence.", [], ["Table"]),
  component("Data", "Code", "code", "code", 64, "Displays code snippets or inline technical text."),
  component("Data", "Heading", "heading", "text-input", 51, "Marks text as a section title in the content hierarchy.", [], ["Text field"]),
  component("Data", "Inline edit", "inline-edit", "inline-edit", 44, "Lets people switch content between read and edit states in place."),
  component("Data", "Visually hidden", "visually-hidden", "focus-ring", 23, "Keeps content available to assistive technology without displaying it visually."),

  component("Primitives", "Grid", "grid", "grid", 62, "Arranges content across rows and columns.", [], ["Flex"]),
  component("Tooling", "Design tokens", "design-tokens", "tag", 84, "Stores named design decisions for reuse across products."),
];

// Components no verified system implements are left out of the site. The link
// builder still reads the full list, so they return once a system matches.
export function getComponentsCatalog(): CatalogComponent[] {
  return componentsCatalog
    .map((component) => ({ ...component, systemCount: getVerifiedSystemCount(component.slug) }))
    .filter((component) => component.systemCount > 0);
}
