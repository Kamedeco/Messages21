const margin = { top: 70, right: 100, bottom: 40, left: 100 };
const width = 1500 - margin.left - margin.right;
const height = 650 - margin.top - margin.bottom;

const svg = d3.select('svg')
    .attr("viewBox", [0, 0, width + margin.left + margin.right, height + margin.bottom + margin.top])
    .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`)

svg.append("text")
    .attr("class", "chart-title")
    .attr("x", margin.left - 100)
    .attr("y", margin.top - 100)
    .style("font-size", "24px")
    .style("font-weight", "bold")
    .style("font-family", "sans-serif")
    .text("Group Chat Messages: III");

const x = d3.scaleTime()
  .range([0, width]);

const y = d3.scaleLinear()
  .range([height, 0]);

d3.json("maingroup.json").then(function(json) {

    // Convert date strings into dates 
    const parser = d3.timeParse('%Y-%m-%d')
    json.forEach(d => {
        d.date = parser(d.date)
    });
    json.sort((a, b) => a.date - b.date);

    x.domain(d3.extent(json, d => d.date));
    y.domain([0, d3.max(json, d => d.message_count)]);
    var xz = x;

    svg.selectAll("yGrid")
        .data(y.ticks())
        .join("line")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", d => y(d))
        .attr("y2", d => y(d))
        .attr("stroke", "#e0e0e0")
        .attr("stroke-width", .5)
    
    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("y", 0 - 70)
        .attr("x", 0 - (height / 2))
        .attr("dy", "1em")
        .style("text-anchor", "middle")
        .style("font-size", "14px")
        .style("fill", "#777")
        .style("font-family", "sans-serif")
        .text("Number of Messages");

    const xAxis = (g, x) => g
      .call(d3.axisBottom(x).ticks(width / 200  ).tickFormat(d3.timeFormat("%b %d %Y")))

    svg.append("clipPath")
      .attr("id", 'clip')
    .append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", width)
      .attr("height", height);

    const zoom = d3.zoom()
      .scaleExtent([1, 64])
      .extent([[margin.left, 0], [width - margin.right, height]])
      .translateExtent([[margin.left, -Infinity], [width - margin.right, Infinity]])
      .on("zoom", zoomed);
    

    function zoomed(event) {
        xz = event.transform.rescaleX(x);
        d3.select('.graph-line')
            .datum(json)
            .attr("clip-path", "url(#clip)")
            .attr("fill", "none")
            .attr("stroke", "steelblue")
            .attr("stroke-width", 1)
            .attr("d", line.x(d => xz(d.date)));
                    
        gx.call(xAxis, xz);
        hideTooltip();
    }
    svg.call(zoom)
      
    const gx = svg.append("g")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x)
        .ticks(d3.timeMonth.every(width / 200)) 
        .tickFormat(d3.timeFormat("%b %Y"))); 

    const gy = svg.append("g")
        .call(d3.axisLeft(y))   

    const line = d3.line()
        .x(d => x(d.date))
        .y(d => y(d.message_count));
    
    svg.append("path")
        .datum(json)
        .attr("class", "graph-line")
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1)
        .attr("d", line);

    const circle = svg.append("circle")
    .attr("r", 0)
    .attr("fill", "steelblue")
    .style("stroke", "white")
    .attr("opacity", .70)
    .style("pointer-events", "none");

    const tooltip = d3.select("body")
        .append("div")
        .attr("class", "tooltip");

    const listeningRect = svg.append("rect")
        .attr("width", width)
        .attr("height", height);

    listeningRect.on("mousemove", displayTooltip)
    
    function displayTooltip(event) {
        const [xCoord] = d3.pointer(event, this);
        const bisectDate = d3.bisector(d => d.date).left;
        const x0 = xz.invert(xCoord);
        const i = bisectDate(json, x0, 1);
        const d0 = json[i - 1];
        const d1 = json[i];
        const d = x0 - d0.date > d1.date - x0 ? d1 : d0;
        const xPos = xz(d.date);
        const yPos = y(d.message_count);
        console.log("tooltip")
    circle.attr("cx", xPos)
      .attr("cy", yPos);

    circle.transition()
      .duration(50)
      .attr("r", 5);

    tooltip
      .style("display", "block")
      .style("left", `${xPos + 150}px`)
      .style("top", `${yPos + 50}px`)
      .html(`<strong>Date:</strong> ${d.date.toLocaleString(undefined, {month: "short", day: "numeric", year: "numeric"})}<br><strong>Messages:</strong> ${d.message_count}`)
    };

    listeningRect.on("mouseleave", hideTooltip)
    
    function hideTooltip() {
        circle.transition()
            .duration(50)
            .attr("r", 0);

        tooltip.style("display", "none");
    };
})