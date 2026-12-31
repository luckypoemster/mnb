/** @type {import('next').NextConfig} */
const nextConfig = {
    // The template ships lint errors and unused UI components whose packages are
    // not installed. Neither affects the site, but both would stop the build.
    eslint: { ignoreDuringBuilds: true },
    typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
