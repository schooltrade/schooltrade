import { defineMcp } from "@lovable.dev/mcp-js";
import listSchoolNews from "./tools/list-school-news";
import listBooks from "./tools/list-books";

export default defineMcp({
  name: "schooltrade-mcp",
  title: "Schooltrade",
  version: "0.1.0",
  instructions:
    "Public Schooltrade tools. Use `list_school_news` for the latest school announcements and `list_books` for public library books. Marketplace listings are community-only and are not available through this unauthenticated server.",
  tools: [listSchoolNews, listBooks],
});
