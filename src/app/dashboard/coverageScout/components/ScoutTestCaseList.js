'use client';
import React from 'react';
import ScoutTestCaseCard from './ScoutTestCaseCard';
import Pagination from '../../components/Pagination';

export default function ScoutTestCaseList({
  testCases,
  page,
  casesPerPage,
  totalTestCases,
  onAccept,
  onIgnore,
  onPageChange,
}) {
  const totalPages = Math.ceil(totalTestCases / casesPerPage);
  const currentPage = Math.min(page, totalPages || 1);
  const startIndex = (currentPage - 1) * casesPerPage;
  const visibleCases = testCases.slice(startIndex, startIndex + casesPerPage);

  return (
    <div>
      {visibleCases.map((tc) => (
        <ScoutTestCaseCard
          key={tc.testCaseId}
          testCase={tc}
          onAccept={onAccept}
          onIgnore={onIgnore}
        />
      ))}

      {totalPages > 1 && (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
