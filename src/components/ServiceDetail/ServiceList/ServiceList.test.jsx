import { render } from "@testing-library/react";
import ServiceList from "./ServiceList";

const makeService = (selectedStation) => ({
  selectedStation,
  stops: ["A", "B", "C"].map((name) => ({
    name,
    status: "",
    hasDeparted: false,
    hasArrived: false,
  })),
});

const renderRoute = (selectedStation) => {
  const { container } = render(
    <ServiceList service={makeService(selectedStation)} />,
  );

  return {
    markers: Array.from(container.querySelectorAll(".stopMarker")),
    segments: Array.from(container.querySelectorAll(".lineSegment")),
  };
};

describe("ServiceList route colors", () => {
  test.each([null, -1, 3, 1.5])(
    "keeps all stops and connectors neutral for invalid selected index %s",
    (selectedStation) => {
      const { markers, segments } = renderRoute(selectedStation);

      [...markers, ...segments].forEach((element) => {
        expect(element.classList.contains("before")).toBe(false);
        expect(element.classList.contains("after")).toBe(false);
      });
    },
  );

  test("colors stops around the selected station without coloring it as after", () => {
    const { markers, segments } = renderRoute(1);

    expect(markers[0].classList.contains("before")).toBe(true);
    expect(markers[1].classList.contains("before")).toBe(false);
    expect(markers[1].classList.contains("after")).toBe(false);
    expect(markers[2].classList.contains("after")).toBe(true);

    expect(segments[0].classList.contains("before")).toBe(true);
    expect(segments[1].classList.contains("before")).toBe(true);
    expect(segments[2].classList.contains("after")).toBe(true);
    expect(segments[3].classList.contains("after")).toBe(true);
  });
});
