'use client';
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  const [acceptingId, setAcceptingId] = useState(null);
  const [ignoringId, setIgnoringId] = useState(null);

  const totalPages = Math.ceil(totalTestCases / casesPerPage);
  const currentPage = Math.min(page, totalPages || 1);
  const startIndex = (currentPage - 1) * casesPerPage;
  const visibleCases = testCases.slice(startIndex, startIndex + casesPerPage);

  const handleAccept = async (tc) => {
    setAcceptingId(tc.testCaseId);
    await onAccept(tc);
    setAcceptingId(null);
  };

  const handleIgnore = async (tc) => {
    setIgnoringId(tc.testCaseId);
    await onIgnore(tc);
    setIgnoringId(null);
  };

  return (
    <div>
      <AnimatePresence>
        {visibleCases.map((tc) => (
          <motion.div
            key={tc.testCaseId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <ScoutTestCaseCard
              testCase={tc}
              loadingAccept={acceptingId === tc.testCaseId}
              loadingIgnore={ignoringId === tc.testCaseId}
              onAccept={() => handleAccept(tc)}
              onIgnore={() => handleIgnore(tc)}
            />
          </motion.div>
        ))}
      </AnimatePresence>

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
