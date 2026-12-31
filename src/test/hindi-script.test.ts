import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";

describe("Hindi birthday copy", () => {
    it("uses no Bengali characters in Hindi templates", () => {
        const templates = readFileSync("src/config/hindiTemplates.ts", "utf8");
        expect(templates).not.toMatch(/[\u0980-\u09ff]/u);
    });

    it("uses no Bengali characters in the Hindi quiz branch", () => {
        const path = "src/components/birthday/BirthdayQuiz.tsx";
        const quiz = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
        const hindiBranches: string[] = [];
        function visit(node: ts.Node) {
            if (ts.isIfStatement(node) && node.expression.getText(quiz) === "isHindi") {
                hindiBranches.push(node.thenStatement.getText(quiz));
            }
            ts.forEachChild(node, visit);
        }
        visit(quiz);
        expect(hindiBranches.join("\n")).toContain("आयरन");
        expect(hindiBranches.join("\n")).not.toMatch(/[\u0980-\u09ff]/u);
    });
});
