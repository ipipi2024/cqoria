/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      // Learning-optimized color system
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        // Primary brand colors (Knowledge Tree theme)
        primary: {
          50: '#f0fdf9',   // Very light sage
          100: '#dcfce7',  // Light sage
          200: '#bbf7d0',  // Soft sage
          300: '#86efac',  // Medium sage
          400: '#4ade80',  // Bright sage
          500: '#059669',  // Main sage (interactive elements)
          600: '#047857',  // Dark sage
          700: '#065f46',  // Deeper sage
          800: '#064e3b',  // Forest
          900: '#022c22',  // Deep forest
          DEFAULT: '#059669',
          foreground: "hsl(var(--primary-foreground))",
        },

        // Learning environment backgrounds
        learning: {
          cream: '#fefce8',      // Main reading background
          'cream-dark': '#fef7cd', // Slightly darker cream
          'sage-light': '#f0fdf9', // Light sage background
        },

        // Branch hierarchy colors
        branch: {
          l1: '#0891b2',    // Level 1 branches (teal)
          l2: '#0284c7',    // Level 2 branches (blue)
          l3: '#7c3aed',    // Level 3+ branches (purple)
          l4: '#a855f7',    // Deep branches (light purple)
        },

        // Highlighting system
        highlight: {
          selection: '#fef3c7',    // Text selection
          active: '#f59e0b',       // Active branch origin
          amber: '#f59e0b',        // Warm amber
          'amber-light': '#fef3c7', // Light amber
        },

        // Cognitive comfort colors
        text: {
          primary: '#1f2937',      // Main reading text
          secondary: '#4b5563',    // Secondary text
          muted: '#6b7280',        // Muted text
        },

        // Status colors (learning context)
        success: '#059669',        // Understanding achieved
        warning: '#f59e0b',        // Needs attention
        error: '#dc2626',          // Confusion/error
        info: '#0891b2',          // Information

        // Standard UI colors (shadcn compatibility)
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },

      // Typography system for learning
      fontFamily: {
        // Reading fonts (serif for better comprehension)
        reading: ['Charter', 'Georgia', 'serif'],
        // UI fonts (clean, minimal cognitive load)
        sans: ['var(--font-geist-sans)', 'Inter', 'system-ui', 'sans-serif'],
        // Code fonts
        mono: ['var(--font-geist-mono)', 'JetBrains Mono', 'monospace'],
      },

      // Typography scale
      fontSize: {
        // Reading text
        'reading-sm': ['16px', { lineHeight: '1.7' }],
        'reading-base': ['18px', { lineHeight: '1.8' }],
        'reading-lg': ['20px', { lineHeight: '1.8' }],

        // UI text hierarchy
        'ui-xs': ['12px', { lineHeight: '1.4' }],
        'ui-sm': ['14px', { lineHeight: '1.5' }],
        'ui-base': ['16px', { lineHeight: '1.6' }],
        'ui-lg': ['18px', { lineHeight: '1.6' }],

        // Headings
        'h1': ['32px', { lineHeight: '1.2', fontWeight: '700' }],
        'h2': ['28px', { lineHeight: '1.3', fontWeight: '600' }],
        'h3': ['24px', { lineHeight: '1.4', fontWeight: '600' }],
        'h4': ['20px', { lineHeight: '1.5', fontWeight: '500' }],
      },

      // Systematic spacing
      spacing: {
        'section': '3rem',     // Between major sections
        'component': '1.5rem', // Between components
        'element': '1rem',     // Between elements
        'tight': '0.5rem',     // Tight spacing
        'reading': '2rem',     // Reading content spacing
      },

      // Learning-optimized shadows
      boxShadow: {
        'learning': '0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.05)',
        'branch': '0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        'highlight': '0 0 0 3px rgb(245 158 11 / 0.1)',
        'focus-visible': '0 0 0 2px rgb(5 150 105 / 0.5)',
      },

      // Border radius for organic feel
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        'learning': '12px',    // Main components
        'branch': '8px',       // Branch elements
        'subtle': '6px',       // Subtle rounding
      },

      // Animation for smooth transitions
      animation: {
        'branch-appear': 'fadeInUp 0.3s ease-out',
        'highlight-pulse': 'pulse 1.5s ease-in-out infinite',
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },

      // Keyframes for animations
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        fadeInUp: {
          '0%': {
            opacity: '0',
            transform: 'translateY(20px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
      },
    },
  },
  plugins: [
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwindcss-animate")
  ],
}