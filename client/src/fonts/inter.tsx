// Font setup for CRM Platform using Inter font
// Based on SMAAS Font Setup Guide - Inter (v1)

import '@fontsource/inter/400.css'; // Regular weight
import '@fontsource/inter/500.css'; // Medium weight
import '@fontsource/inter/600.css'; // Semi-bold weight
import '@fontsource/inter/700.css'; // Bold weight

// CSS variables for consistent font usage
export const fontFamily = {
  inter: '"Inter", ui-sans-serif, system-ui, "-apple-system", "Segoe UI", Roboto, Arial, "Apple Color Emoji", "Segoe UI Emoji"'
};

// Typography weights as per SMAAS guide:
// Headings: 600-700 (font-semibold, font-bold)
// Labels/Buttons: 500 (font-medium)
// Body: 400 (font-normal)

export const typographyStyles = {
  // Heading styles as per SMAAS guide
  heading: {
    fontSize: '1.5rem', // text-xl -> text-2xl range
    fontWeight: 600, // font-semibold
    letterSpacing: '-0.02em', // tracking-tight
    lineHeight: 1.25, // leading-snug
  },
  
  // Body text styles
  body: {
    fontSize: '0.9375rem', // text-[15px]
    fontWeight: 400, // font-normal
    letterSpacing: '0em', // tracking-normal
    lineHeight: 1.625, // leading-relaxed
  },
  
  // Label/button styles
  label: {
    fontSize: '0.875rem', // text-sm
    fontWeight: 500, // font-medium
    letterSpacing: '0em',
    lineHeight: 1.25,
  }
};
