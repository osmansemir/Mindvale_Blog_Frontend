import { Empty, EmptyDescription, EmptyTitle } from "../ui/empty";
import { ItemGroup, ItemSeparator } from "../ui/item";
import ArticleCard from "./ArticleCard";
import React from "react";

function ArticleList({ articles }) {
  return (
    <>
      {articles.length === 0 && (
        <Empty>
          <EmptyTitle>No Articles yet</EmptyTitle>
          <EmptyDescription>
            You can start creating articles to display them here.
          </EmptyDescription>
        </Empty>
      )}
      <ItemGroup>
        {articles.map((article, index) => (
          <React.Fragment key={article._id}>
            <ArticleCard article={article} />
            {index !== articles.length - 1 && <ItemSeparator />}
          </React.Fragment>
        ))}
      </ItemGroup>
    </>
  );
}

export default ArticleList;
