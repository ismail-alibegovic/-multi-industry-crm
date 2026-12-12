// @vitest-environment node
import { afterEach, describe, it, expect, vi } from "vitest";
import { getCandidateNames, type WebhookPayload } from "./candidateNames";

const BUCKET_URL =
  "http://127.0.0.1:54321/storage/v1/object/public/attachments";

const ORG = "6f1c2b3a-1111-4222-8333-944455556666";
const OTHER_ORG = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

const payloadWith = (attachments: unknown[]) =>
  ({ old_record: { attachments } }) as WebhookPayload;

describe("getCandidateNames", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the file names stored in the attachments paths", () => {
    const payload = payloadWith([
      { path: `${ORG}/0.8262106278726917.pdf` },
      { path: `${ORG}/0.1234` },
    ]);

    expect(getCandidateNames(payload, ORG)).toEqual([
      `${ORG}/0.8262106278726917.pdf`,
      `${ORG}/0.1234`,
    ]);
  });

  it("reads the name from the src URL when the path is missing or empty", () => {
    const payload = payloadWith([
      { src: `${BUCKET_URL}/${ORG}/0.11.pdf` },
      { path: "", src: `${BUCKET_URL}/${ORG}/0.22.png` },
      { path: null, src: `${BUCKET_URL}/${ORG}/0.33.my%20ext` },
    ]);

    expect(getCandidateNames(payload, ORG)).toEqual([
      `${ORG}/0.11.pdf`,
      `${ORG}/0.22.png`,
      `${ORG}/0.33.my ext`,
    ]);
  });

  it("ignores names that do not look like files uploaded by the app", () => {
    const payload = payloadWith([
      { path: "../0.1.txt" },
      { path: "dir/0.12.txt" },
      { path: "attachments/0.13.txt" },
      { path: `${ORG}/logo.png` },
      { path: `${ORG}/0.14.tar.gz` },
      { path: `${ORG}/9.5e-7.pdf` },
      { path: `${ORG}/sub/0.16.pdf` },
      { src: `${BUCKET_URL}/${ORG}/logo.png` },
      { src: `${BUCKET_URL}/${ORG}/..%2F0.15.txt` },
      { src: "not a url" },
    ]);

    expect(getCandidateNames(payload, ORG)).toEqual([]);
  });

  it("returns each name once", () => {
    const payload = payloadWith([
      { path: `${ORG}/0.5.pdf` },
      { path: `${ORG}/0.5.pdf`, src: `${BUCKET_URL}/${ORG}/0.5.pdf` },
    ]);

    expect(getCandidateNames(payload, ORG)).toEqual([`${ORG}/0.5.pdf`]);
  });

  it("ignores files of other businesses and files outside a business folder", () => {
    const payload = payloadWith([
      { path: `${OTHER_ORG}/0.7.pdf` },
      { src: `${BUCKET_URL}/${OTHER_ORG}/0.8.pdf` },
      { path: "0.9.pdf" },
      { src: `${BUCKET_URL}/0.10.pdf` },
    ]);

    expect(getCandidateNames(payload, ORG)).toEqual([]);
  });

  it("returns nothing when the caller's business id is not a uuid", () => {
    const payload = payloadWith([{ path: "x/0.1.pdf" }]);

    expect(getCandidateNames(payload, "x")).toEqual([]);
  });

  it("returns no names when the payload has no usable attachments", () => {
    expect(getCandidateNames({}, ORG)).toEqual([]);
    expect(getCandidateNames({ old_record: null }, ORG)).toEqual([]);
    expect(
      getCandidateNames(
        {
          old_record: { attachments: "0.1.pdf" },
        } as unknown as WebhookPayload,
        ORG,
      ),
    ).toEqual([]);
    expect(getCandidateNames(payloadWith([null, 42, {}]), ORG)).toEqual([]);
  });

  it("checks at most 100 names per call", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const payload = payloadWith(
      Array.from({ length: 120 }, (_, i) => ({
        path: `${ORG}/0.${i + 1}.pdf`,
      })),
    );

    const names = getCandidateNames(payload, ORG);

    expect(names).toHaveLength(100);
    expect(names[0]).toBe(`${ORG}/0.1.pdf`);
    expect(names[99]).toBe(`${ORG}/0.100.pdf`);
  });
});
