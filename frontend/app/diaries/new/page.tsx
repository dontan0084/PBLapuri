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
          color="#2b2f48"
          mb={2}
        >
          絵日記を書く
        </Heading>

        <Text color="#68738a">
          
        </Text>
      </Box>

      <DiaryForm />
    </Container>
  );
}