export interface CafecitoDonation {
  name: string
  count: number
}

export interface LatestCafecitosData {
  latestCoffees: CafecitoDonation[]
  topDonations: CafecitoDonation[]
}
