"use client";

import {
  Box,
  Container,
  Heading,
  Text,
} from "@chakra-ui/react";

import DiaryForm from "../../../components/DiaryForm";

export default function NewDiaryPage() {
  return (
    <Container
      maxW="800px"
      py={10}
    >
      <Box mb={8}>
        <Heading
          size="2xl"
          color="#48392b"
          mb={2}
        >
          絵日記を書く
        </Heading>

        <Text color="#8a7968">
          今日の出来事や気持ちを記録しましょう。
        </Text>
      </Box>

      <DiaryForm />
    </Container>
  );
}