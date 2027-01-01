// Render on each request so new posts appear without a redeploy.
export const dynamic = "force-dynamic";

import { fetchBlogPage, fetchCategories } from "@/lib/api";
import BlogList from "@/components/PagedBlogList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";

export default async function TagPage({
    params,
}: {
    params: { tag: string; page?: string };
}) {
    const page = Number(params?.page ?? 1);
    if (!Number.isInteger(page) || page < 1) notFound();
    // Non-Latin tags arrive URL-encoded.
    const tag = decodeURIComponent(params.tag);
    const { blogs, totalPages } = await fetchBlogPage(page, undefined, tag);
    if (page > totalPages) notFound();
    const categories = await fetchCategories();

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-4xl font-bold mb-8">Tag: {tag}</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                    <BlogList
                        blogs={blogs}
                        page={page}
                        totalPages={totalPages}
                        basePath={`/tag/${encodeURIComponent(tag)}`}
                    />
                </div>
                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Categories</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2">
                                {categories.map((category: any) => (
                                    <li key={category.slug}>
                                        <Link
                                            href={`/category/${category.slug}`}>
                                            <Button
                                                variant="ghost"
                                                className="w-full justify-start">
                                                {category.name}
                                            </Button>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
