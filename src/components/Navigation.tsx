'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';

const navItems = [
  { href: '/home', label: '首页 HOME' },
  { href: '/works', label: '作品 WORKS' },
  { href: '/skills', label: '技能 SKILLS' },
  { href: '/about', label: '关于 ABOUT' },
];

const Navigation = () => {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // 首页和作品页：菜单栏不填底色，只保留索引文字
  const bare = pathname === '/home' || pathname === '/works';
  const activeClass = bare ? 'text-zinc-100 underline underline-offset-8' : 'bg-zinc-800 text-zinc-100';

  return (
    <motion.nav
      className={`sticky top-0 z-50 ${bare && !isMenuOpen ? '' : 'bg-black/85 backdrop-blur-md'}`}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="min-w-0">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link href="/" className="whitespace-nowrap text-xl font-bold text-zinc-100">
                SHIHAO D. DUAN
              </Link>
            </motion.div>
          </div>

          <button
            type="button"
            className="rounded-md px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800/60 hover:text-white sm:hidden"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
          >
            {isMenuOpen ? 'CLOSE' : 'MENU'}
          </button>

          <div className="hidden items-center space-x-8 sm:flex">
            {navItems.map((item, index) => (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href={item.href}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? activeClass
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                  }`}
                >
                  {item.label}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {isMenuOpen && (
          <div id="mobile-navigation" className="space-y-1 pb-4 sm:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === item.href
                    ? activeClass
                    : 'text-zinc-300 hover:bg-zinc-800/60 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </motion.nav>
  );
};

export default Navigation;
