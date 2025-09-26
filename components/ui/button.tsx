import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-learning text-ui-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary-500 text-white hover:bg-primary-600 shadow-learning hover:shadow-branch dark:bg-primary-600 dark:hover:bg-primary-700",
        destructive:
          "bg-red-500 text-white hover:bg-red-600 shadow-learning hover:shadow-branch dark:bg-red-600 dark:hover:bg-red-700",
        outline:
          "border border-primary-300 dark:border-primary-600 bg-transparent text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-800 dark:hover:text-primary-200",
        secondary:
          "bg-learning-sage-light dark:bg-gray-700 text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-gray-600 border border-primary-200 dark:border-gray-600",
        ghost: "text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-gray-700 hover:text-primary-800 dark:hover:text-primary-200",
        link: "text-primary-500 dark:text-primary-400 underline-offset-4 hover:underline",
        branch: "bg-branch-l1 text-white hover:bg-cyan-700 shadow-learning hover:shadow-branch dark:bg-cyan-600 dark:hover:bg-cyan-700",
        highlight: "bg-highlight-amber text-gray-900 hover:bg-amber-400 shadow-learning hover:shadow-branch dark:bg-amber-600 dark:text-gray-100 dark:hover:bg-amber-500",
      },
      size: {
        default: "h-10 px-6 py-3",
        sm: "h-8 px-4 py-2 text-ui-xs",
        lg: "h-12 px-8 py-4 text-ui-lg",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }