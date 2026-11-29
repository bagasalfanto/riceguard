import * as React from "react"
import { cn } from "@/lib/utils"

export type CardDensity = "default" | "compact" | "flush"

function Card({
  className,
  density = "default",
  ...props
}: React.ComponentProps<"div"> & { density?: CardDensity }) {
  return (
    <div
      data-slot="card"
      data-density={density}
      className={cn(
        "group/card flex flex-col rounded-xl border bg-card text-card-foreground shadow-sm",
        density === "flush"
          ? "gap-0 py-0"
          : density === "compact"
            ? "gap-3 py-4"
            : "gap-6 py-6",
        className,
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6 group-data-[density=compact]/card:px-4 group-data-[density=compact]/card:[.border-b]:pb-3 group-data-[density=flush]/card:px-5 group-data-[density=flush]/card:py-4 group-data-[density=flush]/card:[.border-b]:pb-4",
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none font-semibold", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn(
        "px-6 group-data-[density=compact]/card:px-4 group-data-[density=flush]/card:p-0",
        className,
      )}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center px-6 [.border-t]:pt-6 group-data-[density=compact]/card:px-4 group-data-[density=compact]/card:[.border-t]:pt-3 group-data-[density=flush]/card:px-5 group-data-[density=flush]/card:py-3 group-data-[density=flush]/card:[.border-t]:pt-3",
        className,
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
