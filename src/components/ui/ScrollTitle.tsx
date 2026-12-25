import { Fragment } from "react";
import styles from "./ScrollTitle.module.css";

export function ScrollTitle({ children, id }: { children: string; id?: string }) {
  return (
    <h2 id={id} className={styles.title} data-scroll-title>
      {children.split(" ").map((word, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span>{word}</span>
        </Fragment>
      ))}
    </h2>
  );
}
