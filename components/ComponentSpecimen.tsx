import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Image as ImageIcon,
  Inbox,
  Layers,
  Search,
  Settings,
  Upload,
  X,
} from "lucide-react";
import type { ComponentSpecimenType } from "@/lib/components-catalog";
import styles from "./ComponentSpecimen.module.css";

function Lines() {
  return (
    <>
      <span className={styles.line} />
      <span className={styles.line} data-short="true" />
    </>
  );
}

function renderSpecimen(type: ComponentSpecimenType) {
  switch (type) {
    case "accordion":
      return <div className={styles.accordion}><div>Details <ChevronDown size={14} /></div><p>Usage notes</p><div>Examples <ChevronDown size={14} /></div></div>;
    case "alert":
      return <div className={styles.alert}><Bell size={16} /><span><strong>Update available</strong><small>Review guidance.</small></span></div>;
    case "avatar":
      return <div className={styles.avatars}><span>JS</span></div>;
    case "avatar-group":
      return <div className={styles.avatars}><span>JS</span><span>AK</span><span>+3</span></div>;
    case "badge":
      return <div className={styles.inline}><span className={styles.badge}>Beta</span><span className={styles.badge}>12</span></div>;
    case "breadcrumb":
      return <div className={styles.breadcrumb}><span>Home</span><ChevronRight size={12} /><span>Systems</span><ChevronRight size={12} /><strong>Button</strong></div>;
    case "button":
      return <span className={styles.button}><span /></span>;
    case "calendar":
      return <div className={styles.calendar}>{["M", "T", "W", "T", "F", "S", "S", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14"].map((day, index) => <span key={`${day}-${index}`} data-active={day === "10"}>{day}</span>)}</div>;
    case "card":
      return <div className={styles.cardMark}><strong /><Lines /></div>;
    case "checkbox":
      return <div className={styles.options}><label><span className={styles.checkbox} data-checked="true"><Check size={11} /></span>Email updates</label><label><span className={styles.checkbox} />Product news</label></div>;
    case "code":
      return <div className={styles.code}><Code2 size={14} /><span>npm install @system/ui</span></div>;
    case "combobox":
      return <div className={styles.stack}><div className={styles.field} data-focus="true">Ireland <ChevronDown size={14} /></div><div className={styles.menuBox}><div data-active="true">Iceland</div><div>India</div></div></div>;
    case "dialog":
      return <div className={styles.dialog}><header>Archive item <X size={14} /></header><span /><footer>Cancel <b>Archive</b></footer></div>;
    case "divider":
      return <div className={styles.divider}>or</div>;
    case "drawer":
      return <div className={styles.drawer}><aside><Lines /></aside></div>;
    case "dropdown-menu":
      return <div className={styles.menuBox}><header>Actions <ChevronDown size={14} /></header><div>Duplicate</div><div data-active="true">Move</div><div>Delete</div></div>;
    case "empty-state":
      return <div className={styles.empty}><Inbox size={22} /><strong>No results</strong><small>Try another filter.</small></div>;
    case "file-upload":
      return <div className={styles.dropzone}><Upload size={20} /><strong>Drop file</strong><small>SVG, PNG, PDF</small></div>;
    case "focus-ring":
      return <div className={styles.focus}><span className={styles.button}><span /></span></div>;
    case "form":
      return <div className={styles.stack}><div className={styles.field}>Name</div><div className={styles.field}>Email</div><span className={styles.button}><span /></span></div>;
    case "grid":
      return <div className={styles.gridMark}><span /><span /><span /><span /><span /><span /></div>;
    case "icon":
      return <div className={styles.centerIcon}><Settings size={30} /></div>;
    case "image":
      return <div className={styles.imageMark}><ImageIcon size={28} /></div>;
    case "inline-edit":
      return <div className={styles.field} data-focus="true">Editable title</div>;
    case "link":
      return <span className={styles.link}>View documentation</span>;
    case "list":
      return <div className={styles.list}><div data-active="true"><i /><span /></div><div><i /><span /></div><div><i /><span /></div></div>;
    case "logo":
      return <div className={styles.logo}><Layers size={26} /><strong>Brand</strong></div>;
    case "menu":
      return <div className={styles.menuBox}><div data-active="true"><Settings size={14} /> Settings</div><div>Profile</div><div>Billing</div></div>;
    case "pagination":
      return <div className={styles.pagination}><span><ChevronLeft size={14} /></span><span>1</span><b>2</b><span>3</span><span><ChevronRight size={14} /></span></div>;
    case "page":
      return <div className={styles.page}><header /><section><main /><aside /></section></div>;
    case "page-header":
      return <div className={styles.pageHeader}><div className={styles.breadcrumb}><span>Home</span><ChevronRight size={12} /><strong>Settings</strong></div><h4>Project settings</h4><span className={styles.button}><span /></span></div>;
    case "panel":
      return <div className={styles.panel}><main /><aside><Lines /></aside></div>;
    case "progress":
      return <div className={styles.progress}><p><span>Loading</span><span>62%</span></p><div><span /></div></div>;
    case "radio":
      return <div className={styles.options}><label><span className={styles.radio} data-checked="true" />Monthly</label><label><span className={styles.radio} />Yearly</label></div>;
    case "search":
      return <div className={styles.field}><Search size={14} />Search...<kbd>K</kbd></div>;
    case "select":
      return <div className={styles.field}>Design engineer <ChevronDown size={14} /></div>;
    case "skeleton":
      return <div className={styles.skeleton}><span /><div><Lines /></div></div>;
    case "slider":
      return <div className={styles.slider}><span /><b /></div>;
    case "spinner":
      return <div className={styles.spinner} />;
    case "stepper":
      return <div className={styles.stepper}><b><Check size={12} /></b><i /><b data-current="true">2</b><i /><b>3</b></div>;
    case "switch":
      return <div className={styles.switches}><span data-checked="true" /><span /></div>;
    case "table":
      return <div className={styles.table}><header><span>Name</span><span>Status</span><span>Role</span></header><div><span>Kim</span><span>Active</span><span>Admin</span></div><div><span>Ross</span><span>Invited</span><span>Editor</span></div></div>;
    case "tabs":
      return <div className={styles.tabs}><b>Overview</b><span>Activity</span><span>Settings</span></div>;
    case "tag":
      return <div className={styles.inline}><span className={styles.tag}>Tokens <X size={12} /></span><span className={styles.tag}>Beta</span></div>;
    case "text-area":
      return <div className={styles.textarea}>Shared components for product teams.</div>;
    case "text-input":
      return <div className={styles.field}>you@company.com</div>;
    case "time-picker":
      return <div className={styles.timePicker}><span>09</span><b>:</b><span>30</span><small>AM</small></div>;
    case "toast":
      return <div className={styles.toast}><Check size={16} /><span><strong>Changes saved</strong><small>Draft published.</small></span><X size={14} /></div>;
    case "tooltip":
      return <div className={styles.tooltip}><span>Copy link</span><i /></div>;
  }
}

export function ComponentSpecimen({ type }: { type: ComponentSpecimenType }) {
  return (
    <div className={styles.stage} aria-hidden="true">
      <div className={styles.viewFrame}>
        <div className={styles.viewChrome}><span /><span /><span /></div>
        <div className={styles.viewBody}>{renderSpecimen(type)}</div>
      </div>
    </div>
  );
}
