import { Home, Mic2, CheckSquare, BarChart2 } from "lucide-react";

interface BottomNavProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export function BottomNav({ currentPath = "/", onNavigate }: BottomNavProps) {
  const navItems = [
    { label: "Utama", path: "/", icon: Home },
    { label: "Makhraj", path: "/makhraj", icon: Mic2 },
    { label: "Semak", path: "/semak", icon: CheckSquare },
    { label: "Rekod", path: "/rekod", icon: BarChart2 },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto flex max-w-md items-center justify-around border-t border-purple-100 bg-white/95 backdrop-blur-md py-2 shadow-lg">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentPath === item.path;

        return (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate && onNavigate(item.path)}
            className="flex flex-col items-center gap-0.5 text-xs transition active:scale-95"
          >
            <div
              className={`flex items-center justify-center rounded-full px-3.5 py-1 transition ${
                isActive
                  ? "bg-purple-100 text-[#7c3aed] shadow-inner"
                  : "text-gray-400 hover:text-purple-600"
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
            </div>
            <span
              className={`text-[11px] ${
                isActive
                  ? "font-bold text-[#7c3aed]"
                  : "font-medium text-gray-500"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export default BottomNav;