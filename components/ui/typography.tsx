import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const headingVariants = cva(
  "font-medium tracking-tight text-gray-900 dark:text-gray-100",
  {
    variants: {
      variant: {
        h1: "text-h1 font-bold",
        h2: "text-h2 font-semibold",
        h3: "text-h3 font-semibold",
        h4: "text-h4 font-medium",
      },
      color: {
        default: "text-gray-900 dark:text-gray-100",
        primary: "text-primary-700 dark:text-primary-300",
        secondary: "text-gray-600 dark:text-gray-400",
        muted: "text-gray-500 dark:text-gray-500",
      }
    },
    defaultVariants: {
      variant: "h1",
      color: "default",
    },
  }
)

const textVariants = cva(
  "text-gray-900 dark:text-gray-100",
  {
    variants: {
      variant: {
        reading: "font-reading text-reading-base leading-relaxed max-w-prose",
        "reading-sm": "font-reading text-reading-sm leading-relaxed max-w-prose",
        "reading-lg": "font-reading text-reading-lg leading-relaxed max-w-prose",
        body: "text-ui-base leading-normal",
        "body-sm": "text-ui-sm leading-normal",
        "body-lg": "text-ui-lg leading-normal",
        caption: "text-ui-xs leading-tight",
        muted: "text-ui-sm text-gray-500 dark:text-gray-500",
      },
      color: {
        default: "text-gray-900 dark:text-gray-100",
        secondary: "text-gray-600 dark:text-gray-400",
        muted: "text-gray-500 dark:text-gray-500",
        primary: "text-primary-700 dark:text-primary-300",
        success: "text-green-600 dark:text-green-400",
        warning: "text-yellow-600 dark:text-yellow-400",
        error: "text-red-600 dark:text-red-400",
        info: "text-blue-600 dark:text-blue-400",
      }
    },
    defaultVariants: {
      variant: "body",
      color: "default",
    },
  }
)

export interface HeadingProps
  extends Omit<React.HTMLAttributes<HTMLHeadingElement>, "color">,
    VariantProps<typeof headingVariants> {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
}

export interface TextProps
  extends Omit<React.HTMLAttributes<HTMLParagraphElement>, "color">,
    VariantProps<typeof textVariants> {
  as?: "p" | "span" | "div"
}

const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ className, variant, color, as = "h1", ...props }, ref) => {
    const Comp = as
    return (
      <Comp
        className={cn(headingVariants({ variant, color, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Heading.displayName = "Heading"

const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  ({ className, variant, color, as = "p", ...props }, ref) => {
    const Comp = as
    return (
      <Comp
        className={cn(textVariants({ variant, color, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Text.displayName = "Text"

// Convenience components for common use cases
const H1 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, "variant" | "as">>(
  ({ ...props }, ref) => (
    <Heading variant="h1" as="h1" ref={ref} {...props} />
  )
)
H1.displayName = "H1"

const H2 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, "variant" | "as">>(
  ({ ...props }, ref) => (
    <Heading variant="h2" as="h2" ref={ref} {...props} />
  )
)
H2.displayName = "H2"

const H3 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, "variant" | "as">>(
  ({ ...props }, ref) => (
    <Heading variant="h3" as="h3" ref={ref} {...props} />
  )
)
H3.displayName = "H3"

const H4 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, "variant" | "as">>(
  ({ ...props }, ref) => (
    <Heading variant="h4" as="h4" ref={ref} {...props} />
  )
)
H4.displayName = "H4"

const ReadingText = React.forwardRef<HTMLParagraphElement, Omit<TextProps, "variant">>(
  ({ ...props }, ref) => (
    <Text variant="reading" ref={ref} {...props} />
  )
)
ReadingText.displayName = "ReadingText"

const BodyText = React.forwardRef<HTMLParagraphElement, Omit<TextProps, "variant">>(
  ({ ...props }, ref) => (
    <Text variant="body" ref={ref} {...props} />
  )
)
BodyText.displayName = "BodyText"

const Caption = React.forwardRef<HTMLParagraphElement, Omit<TextProps, "variant">>(
  ({ ...props }, ref) => (
    <Text variant="caption" ref={ref} {...props} />
  )
)
Caption.displayName = "Caption"

export {
  Heading,
  Text,
  H1,
  H2,
  H3,
  H4,
  ReadingText,
  BodyText,
  Caption,
  headingVariants,
  textVariants,
}