import axios from "axios";

const api = axios.create({
    baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api/admin`,
    timeout: 10000, // Set a timeout of 10 seconds
});

export const POSTS_PER_PAGE = 5;

// The API returns 10 posts at a time and cannot sort by publish date, so read
// them all, sort here and cut out the page that was asked for.
export const fetchBlogPage = async (
    page = 1,
    category?: string,
    tags?: string
) => {
    try {
        const params = new URLSearchParams({
            include: "category",
            sort: "-id",
        });

        if (category) {
            params.append("filter[category.slug]", category.toString());
        }

        if (tags) {
            params.append("filter[tags]", tags);
        }

        const blogs: any[] = [];
        let apiPage = 1;
        let lastApiPage = 1;
        do {
            params.set("page", apiPage.toString());
            const response = await api.get(`/blogs?${params.toString()}`);
            blogs.push(...(response.data.data || []));
            lastApiPage = response.data.meta?.last_page ?? 1;
            apiPage++;
        } while (apiPage <= lastApiPage);

        const time = (blog: any) => Date.parse(blog.published_at) || 0;
        blogs.sort((a, b) => time(b) - time(a) || b.id - a.id);

        return {
            blogs: blogs.slice(
                (page - 1) * POSTS_PER_PAGE,
                page * POSTS_PER_PAGE
            ),
            totalPages: Math.max(1, Math.ceil(blogs.length / POSTS_PER_PAGE)),
        };
    } catch (error) {
        console.error("Error fetching blogs:", error);
        return { blogs: [], totalPages: 1 };
    }
};

export const fetchBlogs = async (
    page = 1,
    category?: string,
    tags?: string
) => {
    try {
        const params = new URLSearchParams({
            include: "category",
            sort: "-id",
            page: page.toString(),
        });

        if (category) {
            params.append("filter[category.slug]", category.toString());
        }

        if (tags) {
            params.append("filter[tags]", tags);
        }

        const response = await api.get(`/blogs?${params.toString()}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching blogs:", error);
        return { data: [], links: { next: null } };
    }
};

export const fetchBlogBySlug = async (slug: string) => {
    try {
        const response = await api.get(`/blogs/${slug}?include=category`);
        return response.data.data;
    } catch (error) {
        console.error("Error fetching blog by slug:", error);
        return null;
    }
};

export const fetchCategories = async () => {
    try {
        const response = await api.get("/category-blogs");
        return response.data.data;
    } catch (error) {
        console.error("Error fetching categories:", error);
        return [];
    }
};

export default api;
