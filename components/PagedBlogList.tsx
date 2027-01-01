"use client";

import Link from "next/link";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PagedBlogList({
    blogs,
    page,
    totalPages,
    basePath = "",
}: {
    blogs: any[];
    page: number;
    totalPages: number;
    basePath?: string;
}) {
    const pageHref = (n: number) =>
        n === 1 ? basePath || "/" : `${basePath}/page/${n}`;

    if (blogs.length === 0) {
        return <div>No blog posts available</div>;
    }

    return (
        <div className="space-y-8">
            {blogs.map((blog: any) => (
                <Card key={blog.id}>
                    <CardHeader>
                        <CardTitle>
                            <Link
                                href={`/blog/${blog.slug}`}
                                className="hover:underline">
                                {blog.title}
                            </Link>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap gap-2">
                            {(blog.tags || "").split(",").filter(Boolean).map((tag: string) => (
                                <Link key={tag} href={`/tag/${tag.trim()}`}>
                                    <Badge variant="secondary">
                                        {tag.trim()}
                                    </Badge>
                                </Link>
                            ))}
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">
                            {new Date(blog.published_at).toLocaleDateString()}
                        </span>
                        <Link href={`/category/${blog.category.slug}`}>
                            <Badge variant="secondary">
                                {blog.category.name}
                            </Badge>
                        </Link>
                    </CardFooter>
                </Card>
            ))}
            {totalPages > 1 && (
                <nav className="flex items-center justify-between">
                    {page > 1 ? (
                        <Button asChild variant="outline">
                            <Link href={pageHref(page - 1)}>Prev</Link>
                        </Button>
                    ) : (
                        <Button variant="outline" disabled>
                            Prev
                        </Button>
                    )}
                    <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                    </span>
                    {page < totalPages ? (
                        <Button asChild variant="outline">
                            <Link href={pageHref(page + 1)}>Next</Link>
                        </Button>
                    ) : (
                        <Button variant="outline" disabled>
                            Next
                        </Button>
                    )}
                </nav>
            )}
        </div>
    );
}
