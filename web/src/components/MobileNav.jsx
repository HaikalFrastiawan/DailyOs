import React from 'react';

export default function MobileNav({ navItems, activeTab, setActiveTab, isDark, textMuted }) {
  return (
    <nav
      className={`md:hidden fixed bottom-0 inset-x-0 border-t flex items-center justify-around py-2 px-1 z-30 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      {navItems.slice(0, 5).map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold ${
              active ? 'text-blue-600' : textMuted
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
