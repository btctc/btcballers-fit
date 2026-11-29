/** @type {import('next').NextConfig} */
const nextConfig = {
  // The hero photo asks for quality 55 to stay small. Next 16 only serves qualities listed here.
  images: { qualities: [55, 75] },
};

export default nextConfig;
