import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange?: (itemsPerPage: number) => void;
    pageSizeOptions?: number[];
    showPageSizeSelector?: boolean;
    showPageInfo?: boolean;
    maxPageButtons?: number;
    className?: string;
}

export function Pagination({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    onItemsPerPageChange,
    pageSizeOptions = [10, 20, 50, 100],
    showPageSizeSelector = false,
    showPageInfo = true,
    maxPageButtons = 7,
    className,
}: PaginationProps) {
    // Calculate range of items being displayed
    const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    // Generate page numbers to display with ellipsis
    const getPageNumbers = (): (number | 'ellipsis')[] => {
        if (totalPages <= maxPageButtons) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        const pages: (number | 'ellipsis')[] = [];
        const leftSiblingIndex = Math.max(currentPage - 1, 1);
        const rightSiblingIndex = Math.min(currentPage + 1, totalPages);

        const shouldShowLeftEllipsis = leftSiblingIndex > 2;
        const shouldShowRightEllipsis = rightSiblingIndex < totalPages - 1;

        // Always show first page
        pages.push(1);

        if (shouldShowLeftEllipsis) {
            pages.push('ellipsis');
        } else if (leftSiblingIndex === 2) {
            pages.push(2);
        }

        // Show current page and siblings
        for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
            if (i !== 1 && i !== totalPages) {
                pages.push(i);
            }
        }

        if (shouldShowRightEllipsis) {
            pages.push('ellipsis');
        } else if (rightSiblingIndex === totalPages - 1) {
            pages.push(totalPages - 1);
        }

        // Always show last page
        if (totalPages > 1) {
            pages.push(totalPages);
        }

        return pages;
    };

    const pageNumbers = getPageNumbers();

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages && page !== currentPage) {
            onPageChange(page);
            // Scroll to top of page for better UX
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent, page: number) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handlePageChange(page);
        }
    };

    // Don't render if only one page or no items
    if (totalPages <= 1) {
        return null;
    }

    return (
        <div className={cn('flex flex-col sm:flex-row items-center justify-between gap-4 mt-6', className)}>
            {/* Page Info */}
            {showPageInfo && (
                <div className="text-sm text-gray-700 order-2 sm:order-1">
                    Showing <span className="font-medium">{startItem}</span> to{' '}
                    <span className="font-medium">{endItem}</span> of{' '}
                    <span className="font-medium">{totalItems}</span> results
                </div>
            )}

            {/* Pagination Controls */}
            <div className="flex items-center gap-2 order-1 sm:order-2">
                {/* First Page Button */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    aria-label="Go to first page"
                    className="hidden sm:flex"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </Button>

                {/* Previous Page Button */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Go to previous page"
                >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline ml-1">Previous</span>
                </Button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                    {pageNumbers.map((page, index) => {
                        if (page === 'ellipsis') {
                            return (
                                <span
                                    key={`ellipsis-${index}`}
                                    className="px-2 text-gray-500"
                                    aria-hidden="true"
                                >
                                    ...
                                </span>
                            );
                        }

                        return (
                            <button
                                key={page}
                                onClick={() => handlePageChange(page)}
                                onKeyDown={(e) => handleKeyDown(e, page)}
                                className={cn(
                                    'min-w-[2.5rem] h-10 px-3 rounded-md text-sm font-medium transition-colors',
                                    'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                                    currentPage === page
                                        ? 'bg-primary text-white hover:bg-primary/90'
                                        : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                )}
                                aria-label={`Go to page ${page}`}
                                aria-current={currentPage === page ? 'page' : undefined}
                            >
                                {page}
                            </button>
                        );
                    })}
                </div>

                {/* Next Page Button */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Go to next page"
                >
                    <span className="hidden sm:inline mr-1">Next</span>
                    <ChevronRight className="h-4 w-4" />
                </Button>

                {/* Last Page Button */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    aria-label="Go to last page"
                    className="hidden sm:flex"
                >
                    <ChevronsRight className="h-4 w-4" />
                </Button>
            </div>

            {/* Page Size Selector */}
            {showPageSizeSelector && onItemsPerPageChange && (
                <div className="flex items-center gap-2 text-sm order-3">
                    <label htmlFor="page-size" className="text-gray-700">
                        Show:
                    </label>
                    <select
                        id="page-size"
                        value={itemsPerPage}
                        onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
                        className="border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                        aria-label="Items per page"
                    >
                        {pageSizeOptions.map((size) => (
                            <option key={size} value={size}>
                                {size}
                            </option>
                        ))}
                    </select>
                    <span className="text-gray-700">per page</span>
                </div>
            )}
        </div>
    );
}

