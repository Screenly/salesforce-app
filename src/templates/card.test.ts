import '@screenly/edge-apps/test'
import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { createRef } from 'lit-html/directives/ref.js'
import type { Card } from './card.types'

// A stand-in for Chart.js that tracks which canvases have a live chart.
const charts = new Map<HTMLCanvasElement, { destroy: () => void }>()
mock.module('chart.js', () => ({
  Chart: { getChart: (canvas: HTMLCanvasElement) => charts.get(canvas) },
}))

const { mountCards } = await import('./card')

function chartCard(title: string): Card {
  return {
    title,
    contentRef: createRef<HTMLDivElement>(),
    draw: (container) => {
      const canvas = document.createElement('canvas')
      container.appendChild(canvas)
      charts.set(canvas, { destroy: () => charts.delete(canvas) })
    },
  }
}

function textCard(title: string, text: string): Card {
  return {
    title,
    contentRef: createRef<HTMLDivElement>(),
    draw: (container) => {
      const p = document.createElement('p')
      p.textContent = text
      container.appendChild(p)
    },
  }
}

beforeEach(() => charts.clear())

describe('mountCards', () => {
  test('destroys the charts of cards that are gone', () => {
    const grid = document.createElement('div')
    mountCards(grid, [chartCard('A'), chartCard('B'), chartCard('C')])
    expect(charts.size).toBe(3)

    mountCards(grid, [chartCard('A')])
    expect(charts.size).toBe(1)
    expect(grid.querySelectorAll('canvas').length).toBe(1)
  })

  test('keeps the chart count steady across refreshes', () => {
    const grid = document.createElement('div')
    for (let i = 0; i < 5; i++)
      mountCards(grid, [chartCard('A'), chartCard('B')])
    expect(charts.size).toBe(2)
  })

  test('leaves no old chart beside content that replaced it', () => {
    const grid = document.createElement('div')
    mountCards(grid, [chartCard('A')])
    mountCards(grid, [textCard('A', 'No data available')])
    expect(grid.querySelector('canvas')).toBeNull()
    expect(grid.textContent).toContain('No data available')
    expect(charts.size).toBe(0)
  })
})
