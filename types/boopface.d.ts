import type { BoopFace } from "boopface/lite"
import type * as React from "react"

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "boop-face": React.DetailedHTMLProps<
        React.HTMLAttributes<BoopFace>,
        BoopFace
      > & {
        size?: string
        skin?: string
        view?: "2d" | "3d"
        color?: string
        "eye-color"?: string
        "auto-sleep"?: string
        motion?: "auto" | "reduce" | "full"
        petting?: string
        "antenna-drag"?: string
      }
    }
  }
}
