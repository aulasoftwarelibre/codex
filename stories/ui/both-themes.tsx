import type { Decorator } from '@storybook/nextjs-vite'

/** Draws the story in light and dark, side by side. */
export const bothThemes: Decorator = (Story) => (
  <div className="flex flex-wrap gap-4">
    {['light', 'dark'].map((theme) => (
      <div
        className={`${theme} flex-auto rounded-18 bg-bg p-6 text-ink`}
        key={theme}
      >
        <Story />
      </div>
    ))}
  </div>
)
