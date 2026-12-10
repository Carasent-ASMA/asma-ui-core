import { LoadingIcon } from 'src/table/shared-components/LoadingIcon'
import style from './StyledTable.module.scss'

/* if component already has data, but refetching is active */

export const Fetching: React.FC<{ fetching?: boolean }> = ({ fetching = false }) => {
    return fetching ? (
        <div className='ui:absolute ui:inset-0 ui:z-10 ui:flex ui:items-center ui:justify-center ui:bg-white/40'>
            <LoadingIcon className={style['loading-icon']} width={50} height={50} />
        </div>
    ) : null
}
