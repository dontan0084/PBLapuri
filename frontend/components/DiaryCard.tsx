
"use client";

import Link from "next/link";

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Image,
  Text,
} from "@chakra-ui/react";

import type { Diary } from "../types/diary";
import { getDiaryImageUrl } from "../lib/api";

const weatherIcons: Record<string, string> = {
  晴れ: "☀️",
  曇り: "☁️",
  雨: "☔",
  雪: "❄️",
};

const moodIcons: Record<string, string> = {
  楽しい: "😊",
  普通: "😌",
  悲しい: "😢",
  疲れた: "😫",
  怒り: "😠",
};

function formatDate(date: string) {
  const [year, month, day] = date.split("-");

  return `${year}年${Number(month)}月${Number(day)}日`;
}

type DiaryCardProps = {
  diary: Diary;
  detail?: boolean;
};

export default function DiaryCard({
  diary,
  detail = false,
}: DiaryCardProps) {
  const imageUrl = getDiaryImageUrl(
    diary.image_path
  );

  return (
    <Box
      as="article"
      bg="white"
      p={{ base: 5, md: 6 }}
      borderRadius="xl"
      border="1px solid"
      borderColor="#cddae5"
      boxShadow="sm"
    >
      {/* 日付・天気・気分 */}
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={3}
        mb={4}
      >
        <Text fontSize="sm" color="#68758a">
          {formatDate(diary.diary_date)}
        </Text>

        <HStack gap={3} flexWrap="wrap">
          {diary.weather && (
            <Text fontSize="sm" color="#3d4f70">
              {weatherIcons[diary.weather] }
              {" "}
              {diary.weather}
            </Text>
          )}

          {diary.mood && (
            <Text fontSize="sm" color="#3d4470">
              {moodIcons[diary.mood] || ""}
            
            </Text>
          )}
        </HStack>
      </Flex>

      {/* タイトル */}
      <Heading
        as="h2"
        size="xl"
        color="#2b3748"
        mb={4}
        overflowWrap="anywhere"
      >
        {diary.title}
      </Heading>

      {/* 添付画像 */}
      {imageUrl && (
        <Box
          bg="#f4f7fc"
          borderRadius="lg"
          p={3}
          mb={5}
        >
          <Image
            src={imageUrl}
            maxW="100%"
            maxH={detail ? "500px" : "250px"}
            objectFit="contain"
            mx="auto"
            borderRadius="md"
          />
        </Box>
      )}

      {/* 本文 */}
      <Text
        color="#444e62"
        lineHeight="1.9"
        whiteSpace="pre-wrap"
        overflowWrap="anywhere"
        lineClamp={detail ? undefined : 3}
      >
        {diary.content}
      </Text>

      {/* 一覧画面だけ詳細ボタンを表示 */}
      {!detail && (
        <Flex justify="flex-end" mt={5}>
          <Button
            asChild
            variant="outline"
            color="#486180"
            borderColor="#c0c9d9"
            _hover={{ bg: "#f7f3e9" }}
          >
            <Link href={`/diaries/${diary.id}`}>
              詳細を見る →
            </Link>
          </Button>
        </Flex>
      )}
    </Box>
  );
}
