"use client";

import Link from "next/link";

import {
  Box,
  Container,
  Flex,
  Heading,
  Button,
  HStack,
} from "@chakra-ui/react";

export default function Header() {
  return (
    <Box
      as="header"
      bg="#8be8ff"
      borderBottom="1px solid"
      borderColor="#e5dccd"
    >
      <Container maxW="1000px" py={5}>
        <Flex
          justify="space-between"
          align="center"
          gap={4}
          wrap="wrap"
        >
          <Link href="/">
            <Heading
              size="lg"
              color="#3d6e70"
            >
              絵日記
            </Heading>
          </Link>

          <HStack gap={3}>
            <Button
              asChild
              variant="ghost"
              color="#3d6870"
              _hover={{ bg: "#aceefaeb" }}
            >
              <Link href="/">
                日記一覧
              </Link>
            </Button>

            <Button
              asChild
              bg="#5f5df3"
              color="white"
              _hover={{ bg: "#8381f3" }}
            >
              <Link href="/diaries/new">
                ＋ 日記を書く
              </Link>
            </Button>
          </HStack>
        </Flex>
      </Container>
    </Box>
  );
}