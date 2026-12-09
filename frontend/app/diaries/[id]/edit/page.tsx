
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";

import DiaryForm from "../../../../components/DiaryForm";
import { fetchDiary } from "../../../../lib/api";
import type { Diary } from "../../../../types/diary";

export default function EditDiaryPage() {
  const { id } = useParams<{ id: string }>();

  return <EditDiary key={id} id={id} />;
}

function EditDiary({ id }: { id: string }) {
  const [diary, setDiary] = useState<Diary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const validId = /^[1-9]\d*$/.test(id);

  // 既存の日記を取得
  useEffect(() => {
    if (!validId) {
      return;
    }

    let active = true;

    async function loadDiary() {
      try {
        const data = await fetchDiary(id);

        if (active) {
          setDiary(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "日記の取得に失敗しました"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDiary();

    return () => {
      active = false;
    };
  }, [id, validId]);

  return (
    <Container maxW="800px" py={10}>
      <Stack gap={6}>
        <Box>
          <Button
            asChild
            variant="ghost"
            color="#485880"
          >
            <Link href={`/diaries/${id}`}>
              ← 日記詳細へ戻る
            </Link>
          </Button>
        </Box>

        <Box>
          <Heading
            size="2xl"
            color="#2b3248"
            mb={2}
          >
            絵日記を編集する
          </Heading>

          <Text color="#686d8a">
            保存した日記の内容を変更できます。
          </Text>
        </Box>

        {/* 読み込み中 */}
        {validId && loading && (
          <Flex
            align="center"
            justify="center"
            gap={3}
            py={12}
          >
            <Spinner color="#485380" />
            <Text color="#3d4670">
              日記を読み込んでいます...
            </Text>
          </Flex>
        )}

        {/* エラー */}
        {(!validId || (!loading && error)) && (
          <Box
            role="alert"
            bg="red.50"
            color="red.700"
            p={5}
            borderRadius="lg"
          >
            <Text fontWeight="bold" mb={2}>
              日記を編集できませんでした
            </Text>
            <Text>
              {validId
                ? error
                : "無効な日記IDです"}
            </Text>
          </Box>
        )}

        {/* 編集フォーム */}
        {validId && !loading && !error && diary && (
          <DiaryForm diary={diary} />
        )}
      </Stack>
    </Container>
  );
}
