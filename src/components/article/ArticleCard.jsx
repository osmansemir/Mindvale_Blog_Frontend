import {
  Item,
  ItemDescription,
  ItemFooter,
  ItemHeader,
  ItemTitle,
} from "../ui/item";
import { Link } from "react-router-dom";
import ArticleActions from "./ArticleActions";
import PublishedInfo from "./PublishedInfo";

function ArticleCard({ article, isAdmin }) {
  return (
    <Item className="px-0">
      <ItemHeader className="flex-col items-start gap-0">
        <ItemTitle className="text-lg font-bold">
          <Link to={`/articles/${article.slug}`}>{article.title}</Link>
        </ItemTitle>
        <ItemDescription>{article.description}</ItemDescription>
        <PublishedInfo article={article} className="mt-2" />
      </ItemHeader>
      {isAdmin && <ArticleActions id={article._id} />}
      <ItemFooter>
        <Link to={`/articles/${article.slug}`}>Read more</Link>
      </ItemFooter>
    </Item>
  );
}

export default ArticleCard;
