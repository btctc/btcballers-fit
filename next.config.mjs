/** @type {import('next').NextConfig} */
const nextConfig = {
  // The hero photo asks for quality 55 to stay small. Next 16 only serves qualities listed here.
  images: { qualities: [55, 75] },
  // This folder is the project. Without this, a stray package-lock.json in a parent folder
  // makes the build print a warning about which folder to use.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
