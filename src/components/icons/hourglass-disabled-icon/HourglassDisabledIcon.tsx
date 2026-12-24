import type { SVGProps } from 'react'

/**
 * A crossed-out hourglass: Material Symbols `hourglass_disabled`, as drawn in Figma Ad Voca Home on the
 * *Utløpt* (Expired) summary card (`hourglass_disabled`, node `9378:41233`).
 */
export const HourglassDisabledIcon = (props: SVGProps<SVGSVGElement>): JSX.Element => {
    return (
        <svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' {...props}>
            <path
                fill='currentColor'
                d='M20.475 23.3L19.175 22H4V20H6V17C6 15.9833 6.2375 15.0292 6.7125 14.1375C7.1875 13.2458 7.85 12.5333 8.7 12C8.16667 11.6667 7.7125 11.2667 7.3375 10.8C6.9625 10.3333 6.65833 9.81667 6.425 9.25L0.675 3.5L2.1 2.075L21.9 21.875L20.475 23.3ZM15.05 12.15L13.55 10.675C14.3 10.3583 14.8958 9.86667 15.3375 9.2C15.7792 8.53333 16 7.8 16 7V4H8V5.125L4.875 2H20V4H18V7C18 8.06667 17.7417 9.05833 17.225 9.975C16.7083 10.8917 15.9833 11.6167 15.05 12.15ZM8 20H16V18.825L10.475 13.3C9.725 13.6167 9.125 14.1083 8.675 14.775C8.225 15.4417 8 16.1833 8 17V20Z'
            />
        </svg>
    )
}
