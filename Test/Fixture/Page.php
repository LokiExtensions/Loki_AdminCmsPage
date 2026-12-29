<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Fixture;

use Magento\Cms\Api\PageRepositoryInterface;
use Magento\Cms\Model\PageFactory;
use Magento\Framework\DataObject;
use Magento\TestFramework\Fixture\RevertibleDataFixtureInterface;

class Page implements RevertibleDataFixtureInterface
{
    public function __construct(
        private readonly PageFactory $pageFactory,
        private readonly PageRepositoryInterface $pageRepository,
    ) {
    }

    public function apply(array $data = []): ?DataObject
    {
        $page = $this->pageFactory->create();
        $page->setData(array_replace([
            'title' => 'CMS authorization fixture',
            'identifier' => 'loki-cms-fixture',
            'content' => '<p>Original fixture content</p>',
            'is_active' => 1,
            'page_layout' => '1column',
            'stores' => [0],
        ], $data));
        $this->pageRepository->save($page);

        return $page;
    }

    public function revert(DataObject $data): void
    {
        $this->pageRepository->deleteById($data->getId());
    }
}
