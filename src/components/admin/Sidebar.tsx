import React from "react";
import { 
  LayoutDashboard, 
  Package, 
  Layers,
  Map,
  Star, 
  BookOpen, 
  Globe, 
  FolderKanban,
  ToggleRight,
  Settings as SettingsIcon,
  Image as ImageIcon,
  X 
} from "lucide-react";
import { getCurrentFirebaseUser } from "../../lib/firebase";

interface SidebarProps {
  activeMenu: string;
  setActiveMenu: (menu: any) => void;
  lang: "zh" | "en";
  onClose: () => void;
}

export default function Sidebar({ activeMenu, setActiveMenu, lang, onClose }: SidebarProps) {
  return (
    <aside className="w-72 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      <div className="p-8 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Same brand asset as the public footer (/favicon.svg); this slot
              held the pre-rebrand "K" letter until 2026-10-21. */}
          <img src="/favicon.svg" alt="" width={32} height={32} className="w-8 h-8 rounded-xl shadow-lg shadow-orange-500/20" />
          <span className="font-black tracking-tighter text-slate-900">CMS 2.0</span>
        </div>
        <button
          onClick={onClose}
          aria-label={lang === "zh" ? "关闭侧边栏" : "Close sidebar"}
          title={lang === "zh" ? "关闭侧边栏" : "Close sidebar"}
          className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-6 space-y-2">
        <MenuItem
          active={activeMenu === "settings"}
          onClick={() => setActiveMenu("settings")}
          icon={<SettingsIcon className="w-5 h-5" />}
          label={lang === "zh" ? "首页与配置" : "Home & Config"}
        />
        <MenuItem 
          active={activeMenu === "dashboard"} 
          onClick={() => setActiveMenu("dashboard")} 
          icon={<LayoutDashboard className="w-5 h-5" />} 
          label={lang === "zh" ? "控制台" : "Dashboard"} 
        />
        <MenuItem 
          active={activeMenu === "products"} 
          onClick={() => setActiveMenu("products")} 
          icon={<Package className="w-5 h-5" />} 
          label={lang === "zh" ? "产品中心" : "Products"} 
        />
        <MenuItem 
          active={activeMenu === "categories"} 
          onClick={() => setActiveMenu("categories")} 
          icon={<Layers className="w-5 h-5" />} 
          label={lang === "zh" ? "品类管理" : "Categories"} 
        />
        <MenuItem 
          active={activeMenu === "scenarios"} 
          onClick={() => setActiveMenu("scenarios")} 
          icon={<Map className="w-5 h-5" />} 
          label={lang === "zh" ? "场景管理" : "Scenarios"} 
        />
        <MenuItem 
          active={activeMenu === "reviews"} 
          onClick={() => setActiveMenu("reviews")} 
          icon={<Star className="w-5 h-5" />} 
          label={lang === "zh" ? "评测中心" : "Reviews"} 
        />
        <MenuItem 
          active={activeMenu === "guides"} 
          onClick={() => setActiveMenu("guides")} 
          icon={<BookOpen className="w-5 h-5" />} 
          label={lang === "zh" ? "选购指南" : "Guides"} 
        />
        <MenuItem 
          active={activeMenu === "news"} 
          onClick={() => setActiveMenu("news")} 
          icon={<Globe className="w-5 h-5" />} 
          label={lang === "zh" ? "全球资讯" : "Global News"} 
        />
        <MenuItem 
          active={activeMenu === "assets"} 
          onClick={() => setActiveMenu("assets")} 
          icon={<Globe className="w-5 h-5" />} 
          label={lang === "zh" ? "资源库" : "Assets"} 
        />
        <MenuItem 
          active={activeMenu === "imports"} 
          onClick={() => setActiveMenu("imports")} 
          icon={<FolderKanban className="w-5 h-5" />} 
          label={lang === "zh" ? "导入审核" : "Import Review"} 
        />
        <MenuItem 
          active={activeMenu === "hubstatus"} 
          onClick={() => setActiveMenu("hubstatus")} 
          icon={<ToggleRight className="w-5 h-5" />} 
          label={lang === "zh" ? "Hub 发布开关" : "Hub Gate"} 
        />
        <MenuItem 
          active={activeMenu === "hubmedia"} 
          onClick={() => setActiveMenu("hubmedia")} 
          icon={<ImageIcon className="w-5 h-5" />} 
          label={lang === "zh" ? "Hub 富媒体" : "Hub Media"} 
        />
      </nav>

      <div className="p-6 border-t border-slate-100 flex flex-col gap-1">
        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Operator</div>
        <div className="text-xs font-black text-slate-600 truncate">{getCurrentFirebaseUser()?.email}</div>
      </div>
    </aside>
  );
}

function MenuItem({ active, onClick, icon, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all ${active ? "bg-slate-900 text-white shadow-xl shadow-slate-900/10" : "text-slate-500 hover:bg-slate-100"}`}
    >
      <div className={active ? "text-orange-500" : ""}>{icon}</div>
      {label}
    </button>
  );
}
